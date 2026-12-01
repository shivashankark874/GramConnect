import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Search, X } from 'lucide-react';
import {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  ComplaintSubmissionResult,
  UserAccount,
} from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { copyTextToClipboard } from '../utils/complaintId';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';

interface ReportModalProps {
  t: TranslationDictionary;
  currentUser: UserAccount | null;
  onClose: () => void;
  onSubmitComplaint: (payload: {
    citizenName: string;
    citizenEmail?: string;
    mobile: string;
    areaName: string;
    crossName: string;
    category: ComplaintCategory;
    description: string;
  }) => Promise<ComplaintSubmissionResult> | ComplaintSubmissionResult;
  onTrackId: (id: string) => void;
}

const MODAL_INPUT_CLASS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

export const ReportProblemModal: React.FC<ReportModalProps> = ({
  t,
  currentUser,
  onClose,
  onSubmitComplaint,
  onTrackId,
}) => {
  const [citizenName, setCitizenName] = useState(currentUser?.name ?? '');
  const [mobile, setMobile] = useState(currentUser?.mobile ?? '');
  const [category, setCategory] = useState<ComplaintCategory>('water');
  const [areaName, setAreaName] = useState('');
  const [crossName, setCrossName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState<Complaint | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const cleanedMobile = mobile.replace(/\D/g, '');
    if (citizenName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[0-9]{10}$/.test(cleanedMobile)) {
      setError(t.auth.errMobileInvalid);
      return;
    }
    if (!areaName.trim()) {
      setError('Please enter your area or locality name.');
      return;
    }
    if (!crossName.trim()) {
      setError('Please enter your cross number or street name.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Please provide a clear description of the problem.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmitComplaint({
        citizenName: citizenName.trim(),
        citizenEmail: currentUser?.email,
        mobile: cleanedMobile,
        areaName: areaName.trim(),
        crossName: crossName.trim(),
        category,
        description: description.trim(),
      });

      if (!result.ok) {
        setCreatedComplaint(null);
        setError(result.error);
        return;
      }

      setError('');
      setCopyFeedback(null);
      setCreatedComplaint(result.complaint);
    } catch {
      setCreatedComplaint(null);
      setError('Unable to submit complaint right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!createdComplaint) return;
    const ok = await copyTextToClipboard(createdComplaint.id);
    setCopyFeedback(
      ok
        ? `Complaint ID copied: ${createdComplaint.id}`
        : `Please copy your Complaint ID manually: ${createdComplaint.id}`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="page-enter max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-2xl sm:p-8 dark:border-[#223654] dark:bg-[#152238]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
          <div>
            <h2
              id="report-modal-title"
              className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]"
            >
              {createdComplaint ? t.modals.submittedTitle : t.modals.reportTitle}
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
              {createdComplaint ? t.modals.submittedDesc : t.modals.reportSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] text-[#475569] hover:bg-[#F1F5F9] dark:border-[#243958] dark:text-[#A7B3C5] dark:hover:bg-[#101B2D] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdComplaint ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] p-5 dark:border-[#19C37D]/40 dark:bg-[#0C2621]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46] dark:text-[#19C37D]">
                <CheckCircle2 className="h-4 w-4" />
                {t.modals.trackingIdLabel}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-2xl font-bold tracking-tight text-[#0E9F6E] tabular-nums sm:text-3xl dark:text-[#19C37D]">
                  {createdComplaint.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
                >
                  {copyFeedback ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copyFeedback ? 'Copied' : 'Copy Complaint ID'}
                </button>
              </div>
              {copyFeedback && (
                <p className="mt-2 text-xs font-semibold text-[#065F46] dark:text-[#19C37D]">
                  {copyFeedback}
                </p>
              )}
              <div className="mt-3 space-y-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
                <div>{t.categoryLabels[createdComplaint.category]}</div>
                <div>
                  <span className="font-semibold">Area / Locality:</span>{' '}
                  {getComplaintArea(createdComplaint)}
                </div>
                <div>
                  <span className="font-semibold">Cross / Street:</span>{' '}
                  {getComplaintCross(createdComplaint)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setCreatedComplaint(null);
                  setAreaName('');
                  setCrossName('');
                  setDescription('');
                }}
                className="min-h-10 rounded-lg border border-[#CBD8E6] bg-white px-4 py-2 text-sm font-medium text-[#0B172A] hover:bg-[#F4F7FB] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#F8FAFC] dark:hover:bg-[#1B2C47] whitespace-nowrap cursor-pointer"
              >
                {t.modals.fileAnotherBtn}
              </button>
              <button
                type="button"
                onClick={() => onTrackId(createdComplaint.id)}
                className="min-h-10 rounded-lg bg-[#0E9F6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
              >
                {t.modals.trackNowBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  htmlFor="rc-name"
                >
                  {t.modals.fullName}
                </label>
                <input
                  id="rc-name"
                  type="text"
                  required
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  className={MODAL_INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  htmlFor="rc-mobile"
                >
                  {t.modals.mobile}
                </label>
                <input
                  id="rc-mobile"
                  type="tel"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9845012345"
                  className={`${MODAL_INPUT_CLASS} font-mono`}
                />
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                htmlFor="rc-category"
              >
                {t.modals.category}
              </label>
              <select
                id="rc-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className={MODAL_INPUT_CLASS}
              >
                {(Object.keys(t.categoryLabels) as ComplaintCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categoryLabels[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  htmlFor="rc-area"
                >
                  {t.modals.areaName} <span className="text-red-500">*</span>
                </label>
                <input
                  id="rc-area"
                  type="text"
                  required
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  placeholder={t.modals.areaPlaceholder}
                  autoComplete="address-level3"
                  className={MODAL_INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                  htmlFor="rc-cross"
                >
                  {t.modals.crossName} <span className="text-red-500">*</span>
                </label>
                <input
                  id="rc-cross"
                  type="text"
                  required
                  value={crossName}
                  onChange={(e) => setCrossName(e.target.value)}
                  placeholder={t.modals.crossPlaceholder}
                  autoComplete="street-address"
                  className={MODAL_INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
                htmlFor="rc-desc"
              >
                {t.modals.description}
              </label>
              <textarea
                id="rc-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly so the Panchayat field team can locate and fix it."
                className={MODAL_INPUT_CLASS}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-10 rounded-lg border border-[#CBD8E6] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F4F7FB] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#CBD5E1] dark:hover:bg-[#1B2C47] whitespace-nowrap cursor-pointer"
              >
                {t.modals.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0E9F6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B875D] disabled:opacity-60 dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Submitting...' : t.modals.submitComplaint}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface TrackModalProps {
  t: TranslationDictionary;
  complaints: Complaint[];
  initialId?: string;
  onClose: () => void;
}

const STATUS_ORDER: ComplaintStatus[] = ['pending', 'under_review', 'in_progress', 'resolved'];

export const TrackComplaintModal: React.FC<TrackModalProps> = ({
  t,
  complaints,
  initialId = '',
  onClose,
}) => {
  const [query, setQuery] = useState(initialId);
  const [selectedId, setSelectedId] = useState(initialId || (complaints[0]?.id ?? ''));
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (initialId) {
      setQuery(initialId);
      setSelectedId(initialId);
      setNotFound(false);
    }
  }, [initialId]);

  const selectedComplaint = complaints.find(
    (c) => c.id.toLowerCase() === selectedId.trim().toLowerCase(),
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const match = complaints.find((c) => c.id.toLowerCase() === trimmed.toLowerCase());
    if (match) {
      setSelectedId(match.id);
      setNotFound(false);
    } else {
      setSelectedId('');
      setNotFound(true);
    }
  };

  const activeStepIndex = selectedComplaint
    ? STATUS_ORDER.indexOf(selectedComplaint.status)
    : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-modal-title"
    >
      <div className="page-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-2xl sm:p-8 dark:border-[#223654] dark:bg-[#152238]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
          <div>
            <h2
              id="track-modal-title"
              className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]"
            >
              {t.modals.trackTitle}
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
              {t.modals.trackSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] text-[#475569] hover:bg-[#F1F5F9] dark:border-[#243958] dark:text-[#A7B3C5] dark:hover:bg-[#101B2D] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#7E90A8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNotFound(false);
              }}
              placeholder={t.modals.enterIdPlaceholder}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0284C7] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#38BDF8] dark:focus:bg-[#1C2B42]"
            />
          </div>
          <button
            type="submit"
            className="min-h-10 rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0369A1] dark:bg-[#38BDF8] dark:text-[#04131E] dark:hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.modals.searchBtn}
          </button>
        </form>

        {notFound && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
          >
            {t.modals.notFound}
          </p>
        )}

        {selectedComplaint && (
          <div className="mt-6 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#223654] dark:bg-[#101B2D]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-[#1E3250]">
              <div className="font-mono text-base font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                {selectedComplaint.id}
              </div>
              <div className="text-xs font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                {t.statusLabels[selectedComplaint.status]} ·{' '}
                {t.categoryLabels[selectedComplaint.category]}
              </div>
            </div>

            <div className="mt-4">
              <div className="grid gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs sm:grid-cols-2 dark:border-[#1E3250] dark:bg-[#0D1727]">
                <div>
                  <span className="block text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                    {t.modals.areaName}
                  </span>
                  <span className="mt-0.5 block font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    {getComplaintArea(selectedComplaint)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                    {t.modals.crossName}
                  </span>
                  <span className="mt-0.5 block font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    {getComplaintCross(selectedComplaint)}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                {selectedComplaint.description}
              </p>
              <div className="mt-2 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                {selectedComplaint.citizenName} · Logged {selectedComplaint.submittedAt} · Updated{' '}
                {selectedComplaint.updatedAt}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STATUS_ORDER.map((step, idx) => {
                const completed = idx <= activeStepIndex;
                return (
                  <div key={step} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        completed
                          ? 'bg-[#0E9F6E] dark:bg-[#19C37D]'
                          : 'bg-[#DCE5EE] dark:bg-[#1E3250]'
                      }`}
                    />
                    <div
                      className={`text-xs font-medium ${
                        completed
                          ? 'text-[#0B172A] dark:text-[#F8FAFC]'
                          : 'text-[#64748B] dark:text-[#687C99]'
                      }`}
                    >
                      0{idx + 1}. {t.statusLabels[step]}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 border-t border-[#E2E8F0] pt-4 dark:border-[#1E3250]">
              <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                {t.modals.officialRemarks}
              </div>
              <p className="mt-1 text-sm text-[#0B172A] dark:text-[#E2E8F0]">
                {selectedComplaint.adminRemark}
              </p>
            </div>
          </div>
        )}

        <div className="mt-6">
          <div className="text-xs font-semibold text-[#475569] dark:text-[#A7B3C5]">
            {t.modals.recentComplaints}
          </div>
          <div className="mt-2 divide-y divide-[#E5EDF5] rounded-xl border border-[#D8E2EE] bg-white dark:divide-[#1E3250] dark:border-[#223654] dark:bg-[#101B2D]">
            {complaints.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuery(item.id);
                  setSelectedId(item.id);
                  setNotFound(false);
                }}
                className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#F4F7FB] dark:hover:bg-[#152238] cursor-pointer ${
                  selectedComplaint?.id === item.id
                    ? 'bg-[#ECFDF5]/60 dark:bg-[#19C37D]/10'
                    : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    <span className="font-mono font-semibold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                      {item.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.categoryLabels[item.category]}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                    {getComplaintArea(item)} — {getComplaintCross(item)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                  {t.statusLabels[item.status]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
