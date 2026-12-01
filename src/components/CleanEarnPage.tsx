import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Gift,
  History,
  ImagePlus,
  Loader2,
  Lock,
  Recycle,
  Send,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { UserAccount } from '../types/gramconnect';
import {
  COINS_PER_RUPEE,
  CoinTransaction,
  CoinWallet,
  DEFAULT_REWARD_RULES,
  REDEMPTION_CATALOG,
  REWARD_RULES_LIST,
  RewardRedemption,
  ScratchCard,
  WasteCategory,
  WasteReport,
  WasteReportStatus,
  coinsToRupees,
} from '../types/cleanEarn';
import {
  ServiceResult,
  validateWasteImageFile,
} from '../services/cleanEarnService';
import { copyTextToClipboard } from '../utils/complaintId';
import { ScratchCardWidget } from './ScratchCardWidget';

type CleanEarnTab = 'report' | 'my-reports' | 'scratch-cards' | 'wallet';

interface CleanEarnPageProps {
  currentUser: UserAccount | null;
  effectiveUserId: string;
  reports: WasteReport[];
  cards: ScratchCard[];
  wallet: CoinWallet;
  transactions: CoinTransaction[];
  redemptions: RewardRedemption[];
  onSubmitWasteReport: (payload: {
    ward: string;
    location: string;
    description: string;
    submittedCategory: WasteCategory;
    photoFile: File;
  }) => Promise<ServiceResult<WasteReport>>;
  onClaimScratchCard: (cardId: string) => Promise<ServiceResult<{ creditedCoins: number }>>;
  onRequestRedemption: (rewardOptionId: string) => ServiceResult<RewardRedemption>;
  onGoLogin: () => void;
  onGoAdmin: () => void;
  onBackHome: () => void;
}

const WARDS = ['Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 6'];

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const CleanEarnPage: React.FC<CleanEarnPageProps> = ({
  currentUser,
  effectiveUserId,
  reports,
  cards,
  wallet,
  transactions,
  redemptions,
  onSubmitWasteReport,
  onClaimScratchCard,
  onRequestRedemption,
  onGoLogin,
  onGoAdmin,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState<CleanEarnTab>('report');

  // Report Waste form state
  const [category, setCategory] = useState<WasteCategory>('dry_waste');
  const [ward, setWard] = useState<string>(currentUser?.ward || 'Ward 1');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [nonHazardousConfirmed, setNonHazardousConfirmed] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<WasteReport | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Wallet redemption feedback
  const [redemptionFeedback, setRedemptionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Scoped strictly to logged-in villager
  const myReports = useMemo(() => {
    if (!currentUser) return [];
    return reports.filter(
      (r) =>
        r.userId === effectiveUserId ||
        r.userId === currentUser.id ||
        r.userEmail.toLowerCase() === currentUser.email.toLowerCase(),
    );
  }, [reports, currentUser, effectiveUserId]);

  const myCards = useMemo(() => {
    if (!currentUser) return [];
    const myReportIds = new Set(myReports.map((r) => r.reportId));
    return cards.filter(
      (c) =>
        c.userId === effectiveUserId ||
        c.userId === currentUser.id ||
        myReportIds.has(c.reportId),
    );
  }, [cards, currentUser, effectiveUserId, myReports]);

  const unscratchedCardsCount = myCards.filter((c) => c.status === 'unscratched').length;

  const myTransactions = useMemo(() => {
    if (!currentUser) return [];
    return transactions.filter(
      (tx) => tx.userId === effectiveUserId || tx.userId === currentUser.id,
    );
  }, [transactions, currentUser, effectiveUserId]);

  const myRedemptions = useMemo(() => {
    if (!currentUser) return [];
    return redemptions.filter(
      (rdm) => rdm.userId === effectiveUserId || rdm.userId === currentUser.id,
    );
  }, [redemptions, currentUser, effectiveUserId]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateWasteImageFile(file);
    if (!validation.ok) {
      setFormError(validation.error);
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    setFormError('');
    setPhotoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPhotoPreview(objectUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onGoLogin();
      return;
    }
    if (submitting) return;
    setFormError('');
    setSubmittedReport(null);

    if (!photoFile) {
      setFormError('Please upload a clear waste photograph as evidence before submitting.');
      return;
    }
    if (!nonHazardousConfirmed) {
      setFormError(
        'Please confirm that this report does not involve hazardous, medical, or chemical waste.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitWasteReport({
        ward,
        location,
        description,
        submittedCategory: category,
        photoFile,
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setSubmittedReport(result.data);
      setLocation('');
      setDescription('');
      setPhotoFile(null);
      setPhotoPreview(null);
      setNonHazardousConfirmed(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReportId = async (id: string) => {
    const ok = await copyTextToClipboard(id);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2400);
    }
  };

  const handleRedeem = (optionId: string) => {
    setRedemptionFeedback(null);
    const res = onRequestRedemption(optionId);
    if (!res.ok) {
      setRedemptionFeedback({ type: 'error', text: res.error });
      return;
    }
    setRedemptionFeedback({
      type: 'success',
      text: `Redemption request ${res.data.id} submitted (${res.data.coins} coins held pending Gram Panchayat approval).`,
    });
  };

  const statusTextColor = (status: WasteReportStatus) => {
    if (status === 'Approved') return 'text-[#0E9F6E] dark:text-[#19C37D]';
    if (status === 'Under Review') return 'text-[#0284C7] dark:text-[#38BDF8]';
    if (status === 'Rejected') return 'text-red-600 dark:text-red-400';
    if (status === 'Duplicate') return 'text-amber-600 dark:text-amber-400';
    return 'text-[#475569] dark:text-[#A7B3C5]';
  };

  const selectedRule = DEFAULT_REWARD_RULES[category];

  return (
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Top Hero Banner */}
        <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 sm:p-8 dark:border-[#1E3250] dark:bg-[#101B2D]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </button>

              <div className="mt-3 flex items-center gap-2.5 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                <Recycle className="h-4 w-4" />
                <span>Smart Village Cleanliness Initiative · Verified Civic Rewards</span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
                Clean & Earn
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
                Report uncollected village waste with photographic evidence. Once an authorized Gram
                Panchayat administrator verifies your report, you unlock a digital scratch card
                matching the verified waste category and earn coins in your village wallet.
              </p>
            </div>

            {/* Live Wallet Snapshot (real balances only — starts at 0) */}
            <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
              <div className="rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                  Available Coins
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                  {currentUser ? wallet.availableCoins : 0}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                  ≈ ₹{coinsToRupees(currentUser ? wallet.availableCoins : 0)} prototype value
                </div>
              </div>

              <div className="rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-4 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                  Scratch Cards
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                  {unscratchedCardsCount}
                </div>
                <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                  {myCards.length} issued total
                </div>
              </div>
            </div>
          </div>

          {/* Segmented Module Navigation */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5EDF5] pt-5 dark:border-[#1E3250]">
            <div
              role="tablist"
              aria-label="Clean and Earn sections"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#080F1C]"
            >
              {(
                [
                  { id: 'report', label: 'Report Waste', icon: <Camera className="h-3.5 w-3.5" /> },
                  {
                    id: 'my-reports',
                    label: `My Reports (${myReports.length})`,
                    icon: <History className="h-3.5 w-3.5" />,
                  },
                  {
                    id: 'scratch-cards',
                    label: `Scratch Cards (${unscratchedCardsCount})`,
                    icon: <Sparkles className="h-3.5 w-3.5" />,
                  },
                  {
                    id: 'wallet',
                    label: 'Coin Wallet',
                    icon: <Wallet className="h-3.5 w-3.5" />,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                      : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {currentUser?.role === 'admin' && (
              <button
                type="button"
                onClick={onGoAdmin}
                className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#0284C7]/40 bg-[#F0F9FF] px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] hover:bg-[#E0F2FE] dark:border-[#38BDF8]/40 dark:bg-[#0D1E34] dark:text-[#38BDF8] dark:hover:bg-[#152C4A] cursor-pointer"
              >
                Open Admin Verification Queue
              </button>
            )}
          </div>
        </section>

        {/* Auth Gate Notice when browsing logged out */}
        {!currentUser && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#0284C7]/35 bg-[#F0F9FF] p-5 sm:flex-row sm:items-center dark:border-[#38BDF8]/30 dark:bg-[#0D1E34]">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
              <div>
                <h2 className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  Sign in as a Villager to submit waste reports and earn coins
                </h2>
                <p className="mt-0.5 text-xs text-[#475569] dark:text-[#A7B3C5]">
                  Your reports, digital scratch cards, and coin wallet are securely linked to your
                  verified GramConnect account.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoLogin}
              className="min-h-10 shrink-0 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
            >
              Sign In / Register
            </button>
          </div>
        )}

        {/* TAB 1: REPORT WASTE + TRANSPARENT REWARD RULES */}
        {activeTab === 'report' && (
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Waste Photo Report Form */}
            <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238]">
              <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Submit a Waste Photo Report
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Upload a clear photograph of uncollected village waste. An administrator will verify
                the evidence and category before issuing your digital scratch card.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Photo Upload Dropzone */}
                <div>
                  <label className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]">
                    Waste Photograph Evidence (JPG, PNG, or WebP · Max 5 MB)
                  </label>
                  <div className="mt-1.5 rounded-xl border border-dashed border-[#94A3B8] bg-[#F8FAFC] p-5 transition-colors hover:border-[#0E9F6E] dark:border-[#2B4366] dark:bg-[#0D1727] dark:hover:border-[#19C37D]">
                    <input
                      ref={fileInputRef}
                      id="ce-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                    {photoPreview ? (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-lg border border-[#D8E2EE] dark:border-[#1E3250]">
                          <img
                            src={photoPreview}
                            alt="Selected waste evidence preview"
                            className="max-h-60 w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="truncate font-mono text-[#475569] dark:text-[#A7B3C5]">
                            {photoFile?.name}
                          </span>
                          <label
                            htmlFor="ce-photo"
                            className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                          >
                            Replace Photo
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="ce-photo"
                        className="flex flex-col items-center justify-center py-5 text-center cursor-pointer"
                      >
                        <ImagePlus className="h-8 w-8 text-[#0E9F6E] dark:text-[#19C37D]" />
                        <span className="mt-2.5 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          Click to upload waste photograph
                        </span>
                        <span className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                          Include surrounding landmark so ward officers can verify and clean the spot
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Waste Category + Ward */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ce-category"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Waste Category
                    </label>
                    <select
                      id="ce-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as WasteCategory)}
                      className={INPUT_CLASS}
                    >
                      {REWARD_RULES_LIST.map((rule) => (
                        <option key={rule.category} value={rule.category}>
                          {rule.label} ({rule.coins} coins)
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                      Proposed reward upon approval:{' '}
                      <strong className="font-mono text-[#0E9F6E] dark:text-[#19C37D]">
                        {selectedRule.coins} coins
                      </strong>{' '}
                      (₹{coinsToRupees(selectedRule.coins)} prototype equivalent)
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="ce-ward"
                      className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                    >
                      Ward Number
                    </label>
                    <select
                      id="ce-ward"
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      {WARDS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label
                    htmlFor="ce-location"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Specific Location / Landmark
                  </label>
                  <input
                    id="ce-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Behind Bus Stand Corner, North Cross Road"
                    className={INPUT_CLASS}
                  />
                </div>

                {/* Description */}
                <div>
                  <label
                    htmlFor="ce-description"
                    className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Waste Description
                  </label>
                  <textarea
                    id="ce-description"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe approximate pile size, how long it has been there, and nearby access road..."
                    className={INPUT_CLASS}
                  />
                </div>

                {/* Hazardous Waste Safety Confirmation */}
                <label className="flex items-start gap-3 rounded-xl border border-amber-300/60 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nonHazardousConfirmed}
                    onChange={(e) => setNonHazardousConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#19C37D]"
                  />
                  <span>
                    I confirm this photograph was taken safely from a distance and does{' '}
                    <strong>not</strong> involve handling hazardous, biomedical, chemical, or toxic
                    industrial waste. (Hazardous waste handling is never rewarded under Clean &amp;
                    Earn.)
                  </span>
                </label>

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
                  disabled={submitting || !currentUser}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] disabled:opacity-55 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_24px_-6px_rgba(25,195,125,0.5)] cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading & Logging Report...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Clean &amp; Earn Report
                    </>
                  )}
                </button>
              </form>

              {/* Submission Confirmation Card */}
              {submittedReport && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] p-6 dark:border-[#19C37D]/40 dark:bg-[#0C2621]"
                >
                  <div className="flex items-center gap-2 text-[#065F46] dark:text-[#19C37D]">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="text-base font-semibold">Waste Report Submitted Successfully</h3>
                  </div>
                  <p className="mt-1.5 text-sm text-[#334155] dark:text-[#CBD5E1]">
                    Your unique Clean &amp; Earn Report ID:
                  </p>

                  <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#0E9F6E]/25 bg-white px-4 py-3 dark:border-[#19C37D]/30 dark:bg-[#08151B]">
                    <span className="font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                      {submittedReport.reportId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyReportId(submittedReport.reportId)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-[#19C37D] dark:text-[#04140D] cursor-pointer"
                    >
                      {copiedId === submittedReport.reportId ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === submittedReport.reportId ? 'Copied' : 'Copy Report ID'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#A7B3C5]">
                    <span>
                      Status: <strong className="text-[#0B172A] dark:text-[#F8FAFC]">Submitted</strong> ·
                      Awaiting Admin Verification
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('my-reports')}
                      className="font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                    >
                      View in My Reports
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Right Column: Transparent Category Reward Rules & Fairness Policy */}
            <aside className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Transparent Category Reward Rules
                  </h2>
                  <span className="font-mono text-xs text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                    {COINS_PER_RUPEE} coins = ₹1
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  Rewards are fixed by verified category—never random—and issued strictly by
                  trusted backend rules after administrator approval.
                </p>

                <div className="mt-4 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                  {REWARD_RULES_LIST.map((rule) => (
                    <div
                      key={rule.category}
                      className="flex items-start justify-between gap-4 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {rule.label}
                        </div>
                        <div className="mt-0.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                          {rule.description}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <div className="text-sm font-bold text-[#0E9F6E] dark:text-[#19C37D]">
                          {rule.coins} coins
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                          ₹{coinsToRupees(rule.coins)} eq.
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#475569] dark:border-[#223654] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                  <strong>Prototype Notice:</strong> These are configurable prototype reward values
                  for village civic participation, not guaranteed cash payments.
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  <ShieldAlert className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  Fairness &amp; Verification Standards
                </div>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  <li>· One verified reward per eligible waste incident or hotspot.</li>
                  <li>
                    · Repeated reports of an already-rewarded location are automatically flagged as
                    Duplicate and receive 0 coins.
                  </li>
                  <li>
                    · Administrators may correct the waste category based on photo evidence before
                    generating a single one-time scratch card.
                  </li>
                  <li>
                    · Hazardous, medical, or chemical waste handling is strictly excluded from
                    Clean &amp; Earn rewards.
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: MY REPORTS */}
        {activeTab === 'my-reports' && (
          <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 sm:p-7 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  My Waste Reports
                </h2>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                  Only reports submitted under your account are visible here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className="inline-flex min-h-9 self-start items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#19C37D] dark:text-[#04140D] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Submit New Report
              </button>
            </div>

            {myReports.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#CBD8E6] bg-[#F8FAFC] p-10 text-center dark:border-[#243958] dark:bg-[#101B2D]">
                <Recycle className="mx-auto h-8 w-8 text-[#64748B] dark:text-[#7E90A8]" />
                <p className="mt-3 text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                  No waste reports submitted yet.
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  Upload a waste photo in the Report Waste tab to generate your first Clean &amp;
                  Earn Report ID.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {myReports.map((rep) => {
                  const activeCategory = rep.verifiedCategory ?? rep.submittedCategory;
                  return (
                    <article
                      key={rep.id}
                      className="overflow-hidden rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] dark:border-[#223654] dark:bg-[#101B2D]"
                    >
                      <div className="grid sm:grid-cols-12">
                        <div className="h-44 bg-[#0B1526] sm:col-span-4 sm:h-full">
                          <img
                            src={rep.photoUrl}
                            alt={`Waste evidence at ${rep.location}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col justify-between p-4 sm:col-span-8">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                                {rep.reportId}
                              </span>
                              <span className={`text-xs font-semibold ${statusTextColor(rep.status)}`}>
                                {rep.status}
                              </span>
                            </div>

                            <h3 className="mt-1.5 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                              {rep.location}
                            </h3>
                            <div className="mt-0.5 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                              {rep.ward} · {rep.createdAt.slice(0, 10)}
                            </div>

                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                              {rep.description}
                            </p>
                          </div>

                          <div className="mt-4 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs dark:border-[#1E3250]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#64748B] dark:text-[#8A9BB2]">
                                {rep.verifiedCategory ? 'Verified Category' : 'Submitted Category'}
                              </span>
                              <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                                {DEFAULT_REWARD_RULES[activeCategory].label}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#64748B] dark:text-[#8A9BB2]">Reward</span>
                              <span className="font-mono font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                                {rep.status === 'Approved'
                                  ? `${rep.rewardCoins} coins (₹${coinsToRupees(rep.rewardCoins)} eq.)`
                                  : '—'}
                              </span>
                            </div>
                            {rep.adminRemark && (
                              <p className="pt-1 text-[11px] text-[#475569] dark:text-[#A7B3C5]">
                                <strong>Admin Note:</strong> {rep.adminRemark}
                              </p>
                            )}
                            {rep.status === 'Approved' && rep.scratchCardId && (
                              <button
                                type="button"
                                onClick={() => setActiveTab('scratch-cards')}
                                className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                Open Scratch Card ({rep.scratchCardId})
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: DIGITAL SCRATCH CARDS */}
        {activeTab === 'scratch-cards' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
              <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Verified Digital Scratch Cards
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                One scratch card is unlocked for each administrator-approved waste report. Scratch
                or reveal your card to credit the exact verified category reward into your Coin
                Wallet (one-time redemption).
              </p>
            </div>

            {myCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD8E6] bg-white p-12 text-center dark:border-[#243958] dark:bg-[#152238]">
                <Gift className="mx-auto h-9 w-9 text-[#64748B] dark:text-[#7E90A8]" />
                <p className="mt-3 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  No scratch cards unlocked yet
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  Submit a waste report with photo evidence. Once a Gram Panchayat administrator
                  verifies and approves your report, your digital scratch card will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {myCards.map((card) => (
                  <ScratchCardWidget
                    key={card.id}
                    card={card}
                    onClaim={async (id) => {
                      const res = await onClaimScratchCard(id);
                      return res.ok ? { ok: true } : { ok: false, error: res.error };
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: COIN WALLET & PROTOTYPE REDEMPTION */}
        {activeTab === 'wallet' && (
          <div className="space-y-8">
            {/* Wallet KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#0E9F6E]/35 bg-white p-6 dark:border-[#19C37D]/35 dark:bg-[#152238]">
                <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                  <span>Available Balance</span>
                  <Coins className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                </div>
                <div className="mt-3 font-mono text-3xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                  {wallet.availableCoins}{' '}
                  <span className="text-base font-semibold">coins</span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                  ₹{coinsToRupees(wallet.availableCoins)} prototype equivalent (10 coins = ₹1)
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                  Total Earned Coins
                </div>
                <div className="mt-3 font-mono text-3xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                  {wallet.totalEarnedCoins}
                </div>
                <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  Credited from verified scratch cards
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
                <div className="text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
                  Total Redeemed Coins
                </div>
                <div className="mt-3 font-mono text-3xl font-bold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                  {wallet.totalRedeemedCoins}
                </div>
                <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                  {myRedemptions.length} redemption request(s)
                </div>
              </div>
            </div>

            {/* Prototype Reward Redemption Options */}
            <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 sm:p-7 dark:border-[#1E3250] dark:bg-[#152238]">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    Prototype Civic Reward Redemptions
                  </h2>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                    Request prototype village vouchers using verified coins. All requests require
                    Gram Panchayat administrator review and do not represent guaranteed cash
                    payouts.
                  </p>
                </div>
              </div>

              {redemptionFeedback && (
                <div
                  role="status"
                  className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
                    redemptionFeedback.type === 'success'
                      ? 'border-[#0E9F6E]/35 bg-[#ECFDF5] text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]'
                      : 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300'
                  }`}
                >
                  {redemptionFeedback.text}
                </div>
              )}

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {REDEMPTION_CATALOG.map((opt) => {
                  const canAfford = Boolean(currentUser && wallet.availableCoins >= opt.coins);
                  return (
                    <div
                      key={opt.id}
                      className="flex flex-col justify-between rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#223654] dark:bg-[#101B2D]"
                    >
                      <div>
                        <div className="font-mono text-xs font-semibold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
                          {opt.coins} Coins · ₹{coinsToRupees(opt.coins)} prototype value
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {opt.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                          {opt.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleRedeem(opt.id)}
                        className="mt-5 min-h-10 w-full rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B875D] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                      >
                        {canAfford ? 'Request Redemption' : `Need ${opt.coins} Coins`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {myRedemptions.length > 0 && (
                <div className="mt-6 border-t border-[#E5EDF5] pt-5 dark:border-[#1E3250]">
                  <h3 className="text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    My Redemption Requests
                  </h3>
                  <div className="mt-3 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {myRedemptions.map((rdm) => (
                      <div
                        key={rdm.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                            {rdm.rewardTitle}{' '}
                            <span className="font-mono font-normal text-[#64748B] dark:text-[#8A9BB2]">
                              ({rdm.id})
                            </span>
                          </div>
                          <div className="mt-0.5 text-[#475569] dark:text-[#A7B3C5]">
                            {rdm.adminRemark}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                            {rdm.coins} coins (₹{rdm.equivalentInr} eq.)
                          </div>
                          <div
                            className={`font-sans font-semibold ${
                              rdm.status === 'Approved'
                                ? 'text-[#0E9F6E] dark:text-[#19C37D]'
                                : rdm.status === 'Rejected'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {rdm.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Transaction Ledger */}
            <section className="rounded-2xl border border-[#D8E2EE] bg-white p-6 sm:p-7 dark:border-[#1E3250] dark:bg-[#152238]">
              <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Wallet Transaction History
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Every reward credit displays its verified waste category and Clean &amp; Earn Report
                ID.
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Reference / Report ID</th>
                      <th className="px-4 py-3">Category / Details</th>
                      <th className="px-4 py-3 text-right">Coins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                    {myTransactions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-10 text-center text-sm text-[#64748B] dark:text-[#8A9BB2]"
                        >
                          No wallet transactions yet. Claim an approved scratch card to earn your
                          first coins.
                        </td>
                      </tr>
                    ) : (
                      myTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#A7B3C5]">
                            {tx.createdAt.slice(0, 10)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0284C7] tabular-nums whitespace-nowrap dark:text-[#38BDF8]">
                            {tx.reportId ?? tx.redemptionId ?? tx.id}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#0B172A] dark:text-[#F8FAFC]">
                            <div className="font-medium">
                              {tx.category ? DEFAULT_REWARD_RULES[tx.category].label : 'Redemption'}
                            </div>
                            <div className="mt-0.5 text-[#64748B] dark:text-[#8A9BB2]">{tx.note}</div>
                          </td>
                          <td
                            className={`px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums whitespace-nowrap ${
                              tx.type === 'debit'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[#0E9F6E] dark:text-[#19C37D]'
                            }`}
                          >
                            {tx.type === 'debit' ? '-' : '+'}
                            {tx.coins}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
