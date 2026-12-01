import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coins,
  CopyX,
  Eye,
  Gift,
  History,
  Recycle,
  X,
  XCircle,
} from 'lucide-react';
import {
  CoinTransaction,
  DEFAULT_REWARD_RULES,
  REWARD_RULES_LIST,
  RewardRedemption,
  WasteCategory,
  WasteReport,
  WasteReportStatus,
  coinsToRupees,
} from '../types/cleanEarn';
import { findDuplicateWasteReports } from '../services/cleanEarnService';

interface CleanEarnAdminPanelProps {
  reports: WasteReport[];
  transactions: CoinTransaction[];
  redemptions: RewardRedemption[];
  onVerifyReport: (params: {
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
}

type AdminSubTab = 'verification' | 'redemptions' | 'transactions';

export const CleanEarnAdminPanel: React.FC<CleanEarnAdminPanelProps> = ({
  reports,
  transactions,
  redemptions,
  onVerifyReport,
  onReviewRedemption,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('verification');
  const [statusFilter, setStatusFilter] = useState<'all' | WasteReportStatus>('all');
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, WasteCategory>>({});
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const [redemptionRemarks, setRedemptionRemarks] = useState<Record<string, string>>({});
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; caption: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Real Admin Metrics
  const totalReports = reports.length;
  const pendingVerification = reports.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Review',
  ).length;
  const approvedCount = reports.filter((r) => r.status === 'Approved').length;
  const rejectedCount = reports.filter(
    (r) => r.status === 'Rejected' || r.status === 'Duplicate',
  ).length;
  const totalCoinsIssued = transactions
    .filter((tx) => tx.type === 'credit')
    .reduce((sum, tx) => sum + tx.coins, 0);

  const duplicateAlerts = useMemo(() => {
    const flagged: { report: WasteReport; matches: WasteReport[] }[] = [];
    reports.forEach((rep) => {
      if (rep.status === 'Rejected' || rep.status === 'Duplicate') return;
      const matches = findDuplicateWasteReports(rep, reports);
      if (matches.length > 0) {
        flagged.push({ report: rep, matches });
      }
    });
    return flagged;
  }, [reports]);

  const categoryStats = useMemo(() => {
    const rows = REWARD_RULES_LIST.map((rule) => {
      const count = reports.filter(
        (r) => (r.verifiedCategory ?? r.submittedCategory) === rule.category,
      ).length;
      return { ...rule, count };
    });
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxCount };
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (statusFilter === 'all') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  const handleDecision = async (
    rep: WasteReport,
    decision: 'Under Review' | 'Approved' | 'Rejected' | 'Duplicate',
  ) => {
    setActionError(null);
    setActionNotice(null);
    setBusyId(rep.id);
    try {
      const chosenCategory =
        categoryDrafts[rep.id] ?? rep.verifiedCategory ?? rep.submittedCategory;
      const remark = remarkDrafts[rep.id] ?? rep.adminRemark ?? '';

      const res = await onVerifyReport({
        reportId: rep.id,
        decision,
        verifiedCategory: chosenCategory,
        adminRemark: remark,
      });

      if (!res.ok) {
        setActionError(res.error ?? 'Action could not be completed.');
      } else {
        setActionNotice(
          decision === 'Approved'
            ? `Report ${rep.reportId} approved as ${DEFAULT_REWARD_RULES[chosenCategory].label} (${DEFAULT_REWARD_RULES[chosenCategory].coins} coins). Digital scratch card issued.`
            : `Report ${rep.reportId} marked as ${decision}.`,
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRedemptionAction = (
    rdm: RewardRedemption,
    decision: 'Approved' | 'Rejected',
  ) => {
    setActionError(null);
    setActionNotice(null);
    const res = onReviewRedemption({
      redemptionId: rdm.id,
      decision,
      adminRemark: redemptionRemarks[rdm.id] ?? '',
    });
    if (!res.ok) {
      setActionError(res.error ?? 'Failed to review redemption.');
    } else {
      setActionNotice(
        decision === 'Approved'
          ? `Redemption ${rdm.id} approved for ${rdm.userName}.`
          : `Redemption ${rdm.id} rejected and ${rdm.coins} coins refunded to ${rdm.userName}.`,
      );
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0B172A] sm:text-3xl dark:text-[#F8FAFC]">
            Clean &amp; Earn Administration
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
            Verify waste photo evidence, prevent duplicate hotspot rewards, issue category-locked
            scratch cards, and audit wallet transactions.
          </p>
        </div>

        {/* Sub-tab switcher */}
        <div className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg bg-[#EBF1F8] p-1 dark:bg-[#101B2D]">
          {(
            [
              { id: 'verification', label: `Verification (${pendingVerification})` },
              {
                id: 'redemptions',
                label: `Redemptions (${redemptions.filter((r) => r.status === 'Pending').length})`,
              },
              { id: 'transactions', label: `Transactions (${transactions.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-[#0E9F6E] shadow-xs dark:bg-[#152238] dark:text-[#19C37D]'
                  : 'text-[#475569] hover:text-[#0B172A] dark:text-[#A7B3C5] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-[#D8E2EE] bg-white p-4 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#A7B3C5]">
            <span>Total Reports</span>
            <Recycle className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
            {totalReports}
          </div>
        </div>

        <div className="rounded-xl border border-[#D8E2EE] bg-white p-4 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#A7B3C5]">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {pendingVerification}
          </div>
        </div>

        <div className="rounded-xl border border-[#D8E2EE] bg-white p-4 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#A7B3C5]">
            <span>Approved</span>
            <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
            {approvedCount}
          </div>
        </div>

        <div className="rounded-xl border border-[#D8E2EE] bg-white p-4 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#A7B3C5]">
            <span>Rejected / Dup.</span>
            <XCircle className="h-4 w-4 text-red-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-red-600 tabular-nums dark:text-red-400">
            {rejectedCount}
          </div>
        </div>

        <div className="col-span-2 rounded-xl border border-[#0E9F6E]/35 bg-white p-4 lg:col-span-1 dark:border-[#19C37D]/35 dark:bg-[#152238]">
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#A7B3C5]">
            <span>Coins Credited</span>
            <Coins className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
            {totalCoinsIssued}
          </div>
          <div className="font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
            ₹{coinsToRupees(totalCoinsIssued)} eq.
          </div>
        </div>
      </div>

      {/* Category Analytics & Duplicate Hotspot Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 lg:col-span-7 dark:border-[#1E3250] dark:bg-[#152238]">
          <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
            Category-Wise Waste Report Analytics
          </h2>
          <div className="mt-4 space-y-3">
            {categoryStats.rows.map((row) => {
              const pct = Math.round((row.count / categoryStats.maxCount) * 100);
              return (
                <div key={row.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                      {row.label}{' '}
                      <span className="font-mono text-[#64748B] dark:text-[#8A9BB2]">
                        ({row.coins} coins)
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                      {row.count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EFF6] dark:bg-[#0D1727]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0E9F6E] to-[#0284C7] dark:from-[#19C37D] dark:to-[#38BDF8]"
                      style={{ width: `${row.count > 0 ? Math.max(pct, 8) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 lg:col-span-5 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              Duplicate Hotspot Alerts
            </h2>
            <span className="font-mono text-xs font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {duplicateAlerts.length} flagged
            </span>
          </div>

          {duplicateAlerts.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-[#64748B] dark:text-[#8A9BB2]">
              No duplicate waste locations detected across active reports. Location fingerprints are
              automatically checked before any reward is approved.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {duplicateAlerts.slice(0, 4).map(({ report, matches }) => (
                <div
                  key={report.id}
                  className="rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs dark:border-amber-500/35 dark:bg-amber-500/10"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono">{report.reportId}</span> overlaps{' '}
                    <span className="font-mono">{matches.map((m) => m.reportId).join(', ')}</span>
                  </div>
                  <div className="mt-1 text-amber-900/80 dark:text-amber-200/80">
                    {report.ward} · {report.location}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Feedback Alerts */}
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
        >
          {actionError}
        </div>
      )}
      {actionNotice && (
        <div
          role="status"
          className="rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46] dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:text-[#19C37D]"
        >
          {actionNotice}
        </div>
      )}

      {/* SUB-TAB 1: VERIFICATION QUEUE */}
      {subTab === 'verification' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              Waste Evidence Verification Queue
            </h2>
            <select
              aria-label="Filter waste reports by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | WasteReportStatus)}
              className="min-h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B172A] focus:border-[#0E9F6E] dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D]"
            >
              <option value="all">All Statuses ({reports.length})</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Duplicate">Duplicate</option>
            </select>
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-xl border border-[#D8E2EE] bg-white p-10 text-center text-sm text-[#64748B] dark:border-[#1E3250] dark:bg-[#152238] dark:text-[#8A9BB2]">
              No waste reports submitted yet. Reports filed in the Clean &amp; Earn portal will
              appear here for administrator review.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((rep) => {
                const chosenCategory =
                  categoryDrafts[rep.id] ?? rep.verifiedCategory ?? rep.submittedCategory;
                const chosenRule = DEFAULT_REWARD_RULES[chosenCategory];
                const matches = findDuplicateWasteReports(rep, reports);
                const alreadyRewarded = matches.find((m) => m.status === 'Approved');
                const isLocked = rep.status === 'Approved';

                return (
                  <article
                    key={rep.id}
                    className="overflow-hidden rounded-xl border border-[#D8E2EE] bg-white dark:border-[#1E3250] dark:bg-[#152238]"
                  >
                    <div className="grid gap-5 p-5 lg:grid-cols-12">
                      {/* Photo Evidence */}
                      <div className="lg:col-span-3">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              url: rep.photoUrl,
                              caption: `${rep.reportId} · ${rep.ward} · ${rep.location}`,
                            })
                          }
                          className="group relative block h-44 w-full overflow-hidden rounded-lg border border-[#D8E2EE] bg-[#0B1526] dark:border-[#243958] cursor-pointer"
                        >
                          <img
                            src={rep.photoUrl}
                            alt={`Waste photo for ${rep.reportId}`}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-[#080F1C]/80 px-2 py-1 text-[11px] font-semibold text-white">
                            <Eye className="h-3 w-3" />
                            Inspect
                          </span>
                        </button>
                      </div>

                      {/* Report Details */}
                      <div className="space-y-2.5 lg:col-span-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                            {rep.reportId}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                            {rep.userName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                            {rep.createdAt.slice(0, 10)}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                          {rep.location}{' '}
                          <span className="text-xs font-normal text-[#64748B] dark:text-[#8A9BB2]">
                            ({rep.ward})
                          </span>
                        </h3>

                        <p className="text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                          {rep.description}
                        </p>

                        <div className="text-xs text-[#64748B] dark:text-[#8A9BB2]">
                          Current Status:{' '}
                          <strong className="text-[#0B172A] dark:text-[#F8FAFC]">
                            {rep.status}
                          </strong>
                          {rep.scratchCardId && (
                            <>
                              {' '}
                              · Card{' '}
                              <span className="font-mono text-[#0E9F6E] dark:text-[#19C37D]">
                                {rep.scratchCardId}
                              </span>
                            </>
                          )}
                        </div>

                        {matches.length > 0 && rep.status !== 'Duplicate' && (
                          <div className="rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
                            <strong>Duplicate Location Alert:</strong> Matches{' '}
                            <span className="font-mono">
                              {matches.map((m) => `${m.reportId} (${m.status})`).join(', ')}
                            </span>
                            {alreadyRewarded && ' — already rewarded; approval is blocked.'}
                          </div>
                        )}
                      </div>

                      {/* Admin Verification Controls */}
                      <div className="flex flex-col justify-between space-y-3 border-t border-[#E5EDF5] pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 dark:border-[#1E3250]">
                        <div className="space-y-3">
                          <div>
                            <label
                              htmlFor={`cat-${rep.id}`}
                              className="block text-xs font-medium text-[#475569] dark:text-[#A7B3C5]"
                            >
                              Verify / Correct Waste Category
                            </label>
                            <select
                              id={`cat-${rep.id}`}
                              disabled={isLocked}
                              value={chosenCategory}
                              onChange={(e) =>
                                setCategoryDrafts((prev) => ({
                                  ...prev,
                                  [rep.id]: e.target.value as WasteCategory,
                                }))
                              }
                              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B172A] focus:border-[#0E9F6E] disabled:opacity-60 dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:focus:border-[#19C37D]"
                            >
                              {REWARD_RULES_LIST.map((r) => (
                                <option key={r.category} value={r.category}>
                                  {r.label} — {r.coins} coins (₹{coinsToRupees(r.coins)} eq.)
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`rem-${rep.id}`}
                              className="block text-xs font-medium text-[#475569] dark:text-[#A7B3C5]"
                            >
                              Verification Remarks
                            </label>
                            <input
                              id={`rem-${rep.id}`}
                              type="text"
                              disabled={isLocked}
                              value={remarkDrafts[rep.id] ?? rep.adminRemark}
                              onChange={(e) =>
                                setRemarkDrafts((prev) => ({
                                  ...prev,
                                  [rep.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional note for villager"
                              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] disabled:opacity-60 dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                            />
                          </div>
                        </div>

                        {isLocked ? (
                          <div className="rounded-lg border border-[#0E9F6E]/35 bg-[#ECFDF5] px-3 py-2.5 text-xs font-semibold text-[#065F46] dark:border-[#19C37D]/35 dark:bg-[#0C2621] dark:text-[#19C37D]">
                            Verified &amp; Approved · {rep.rewardCoins} coins scratch card issued
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busyId === rep.id || Boolean(alreadyRewarded)}
                              onClick={() => void handleDecision(rep, 'Approved')}
                              className="flex-1 min-h-9 rounded-lg bg-[#0E9F6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B875D] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] cursor-pointer"
                            >
                              Approve ({chosenRule.coins}c)
                            </button>
                            <button
                              type="button"
                              disabled={busyId === rep.id}
                              onClick={() => void handleDecision(rep, 'Duplicate')}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300 cursor-pointer"
                            >
                              <CopyX className="h-3.5 w-3.5" />
                              Duplicate
                            </button>
                            <button
                              type="button"
                              disabled={busyId === rep.id}
                              onClick={() => void handleDecision(rep, 'Rejected')}
                              className="min-h-9 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 2: REDEMPTION REQUESTS */}
      {subTab === 'redemptions' && (
        <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              Prototype Reward Redemption Requests ({redemptions.length})
            </h2>
          </div>

          {redemptions.length === 0 ? (
            <p className="mt-4 text-sm text-[#64748B] dark:text-[#8A9BB2]">
              No redemption requests submitted yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
              {redemptions.map((rdm) => (
                <div
                  key={rdm.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                      <span className="font-mono font-bold text-[#0284C7] dark:text-[#38BDF8]">
                        {rdm.id}
                      </span>
                      <span>·</span>
                      <span>{rdm.userName}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {rdm.coins} coins (₹{rdm.equivalentInr} eq.)
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      {rdm.rewardTitle}
                    </div>
                  </div>

                  {rdm.status === 'Pending' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={redemptionRemarks[rdm.id] ?? ''}
                        onChange={(e) =>
                          setRedemptionRemarks((prev) => ({
                            ...prev,
                            [rdm.id]: e.target.value,
                          }))
                        }
                        placeholder="Office remark..."
                        className="min-h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0E9F6E] dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRedemptionAction(rdm, 'Approved')}
                        className="min-h-9 rounded-lg bg-[#0E9F6E] px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#19C37D] dark:text-[#04140D] cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRedemptionAction(rdm, 'Rejected')}
                        className="min-h-9 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300 cursor-pointer"
                      >
                        Reject &amp; Refund
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`text-xs font-semibold ${
                        rdm.status === 'Approved'
                          ? 'text-[#0E9F6E] dark:text-[#19C37D]'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {rdm.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 3: REWARD TRANSACTION LEDGER */}
      {subTab === 'transactions' && (
        <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
            <h2 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              All Clean &amp; Earn Coin Transactions ({transactions.length})
            </h2>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Villager</th>
                  <th className="px-4 py-3">Report / Ref ID</th>
                  <th className="px-4 py-3">Category / Note</th>
                  <th className="px-4 py-3 text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-[#64748B] dark:text-[#8A9BB2]"
                    >
                      No coin transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#A7B3C5]">
                        {tx.createdAt.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                        {tx.userName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0284C7] tabular-nums whitespace-nowrap dark:text-[#38BDF8]">
                        {tx.reportId ?? tx.redemptionId ?? tx.id}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569] dark:text-[#A7B3C5]">
                        {tx.note}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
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
      )}

      {/* Fullscreen Photo Evidence Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-3xl overflow-hidden rounded-2xl border border-[#243958] bg-[#101B2D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1E3250] px-4 py-3 text-xs text-[#F8FAFC]">
              <span className="font-mono">{previewPhoto.caption}</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#243958] text-[#A7B3C5] hover:text-white cursor-pointer"
                aria-label="Close photo preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.caption}
              className="max-h-[75vh] w-full object-contain bg-[#080F1C]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
