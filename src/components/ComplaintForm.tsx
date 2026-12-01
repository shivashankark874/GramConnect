import React, { useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Send } from 'lucide-react';
import { submitComplaint } from '../services/complaintService';
import { copyTextToClipboard } from '../utils/complaintId';
import { UserAccount } from '../types/gramconnect';

interface ComplaintFormProps {
  user?: UserAccount | null;
  onComplaintCreated?: (complaintId: string) => void;
  onTrackId?: (complaintId: string) => void;
}

export default function ComplaintForm({
  user,
  onComplaintCreated,
  onTrackId,
}: ComplaintFormProps = {}) {
  const [reporterName, setReporterName] = useState(user?.name || '');
  const [category, setCategory] = useState('Road');
  const [areaName, setAreaName] = useState('');
  const [crossName, setCrossName] = useState('');
  const [description, setDescription] = useState('');
  const [complaintId, setComplaintId] = useState('');
  const [submittedLocation, setSubmittedLocation] = useState<{
    areaName: string;
    crossName: string;
  } | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setComplaintId('');
    setSubmittedLocation(null);
    setCopyMessage('');

    const trimmedArea = areaName.trim();
    const trimmedCross = crossName.trim();
    const trimmedDesc = description.trim();

    if (!trimmedArea) {
      setError('Please enter your area or locality name.');
      return;
    }

    if (!trimmedCross) {
      setError('Please enter your cross number or street name.');
      return;
    }

    if (!trimmedDesc) {
      setError('Please describe the village problem before submitting.');
      return;
    }

    setLoading(true);

    try {
      const id = await submitComplaint({
        name: reporterName.trim() || user?.name || 'Villager',
        userId: user?.email || user?.id || 'villager',
        mobile: user?.mobile || '',
        areaName: trimmedArea,
        crossName: trimmedCross,
        category,
        description: trimmedDesc,
      });

      setComplaintId(id);
      setSubmittedLocation({ areaName: trimmedArea, crossName: trimmedCross });
      setAreaName('');
      setCrossName('');
      setDescription('');
      onComplaintCreated?.(id);

      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!complaintId) return;
    const ok = await copyTextToClipboard(complaintId);
    setCopyMessage(
      ok
        ? `Complaint ID copied: ${complaintId}`
        : `Please copy your Complaint ID manually: ${complaintId}`,
    );
  }

  const inputClass =
    'mt-1.5 min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] transition-colors focus:border-[#0E9F6E] focus:bg-white sm:text-sm dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#19C37D] dark:focus:bg-[#1C2B42]';

  return (
    <section
      id="report-complaint-form"
      className="complaint-section rounded-xl border border-[#D8E2EE] bg-white p-5 shadow-xs sm:p-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none"
    >
      <div className="border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
        <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
          Report a Village Problem
        </h2>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
          Log road, drinking water, streetlight, sanitation, or drainage issues directly to the Gram
          Panchayat queue and receive a unique tracking ID immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {!user && (
            <div>
              <label
                htmlFor="cf-name"
                className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
              >
                Your Name
              </label>
              <input
                id="cf-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>
          )}

          <div className={user ? 'sm:col-span-2' : ''}>
            <label
              htmlFor="cf-category"
              className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
            >
              Complaint Category
            </label>
            <select
              id="cf-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option value="Road">Road & Street Repair</option>
              <option value="Water">Drinking Water Supply</option>
              <option value="Streetlight">Streetlight & Solar Lamp</option>
              <option value="Garbage">Garbage & Sanitation</option>
              <option value="Drainage">Drainage & Stormwater</option>
              <option value="Other">Other Civic Issue</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cf-area"
              className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
            >
              Area / Locality Name <span className="text-red-500">*</span>
            </label>
            <input
              id="cf-area"
              type="text"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="Enter your area or locality name"
              required
              autoComplete="address-level3"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="cf-cross"
              className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
            >
              Cross / Street Name <span className="text-red-500">*</span>
            </label>
            <input
              id="cf-cross"
              type="text"
              value={crossName}
              onChange={(e) => setCrossName(e.target.value)}
              placeholder="Enter your cross number or street name"
              required
              autoComplete="street-address"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cf-description"
            className="block text-sm font-medium text-[#1E293B] dark:text-[#E2E8F0]"
          >
            Problem Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="cf-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue clearly so the Panchayat field team can inspect and resolve it quickly..."
            required
            className={inputClass}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0B875D] disabled:opacity-60 sm:w-auto dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] dark:shadow-[0_0_24px_-6px_rgba(25,195,125,0.55)] cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting Complaint...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Submit Complaint
            </>
          )}
        </button>
      </form>

      {complaintId && (
        <div
          ref={resultRef}
          role="status"
          className="success-message mt-6 rounded-xl border border-[#0E9F6E]/35 bg-[#ECFDF5] p-6 dark:border-[#19C37D]/40 dark:bg-[#0C2621] dark:shadow-[0_0_32px_-12px_rgba(25,195,125,0.4)]"
        >
          <div className="flex items-center gap-2.5 text-[#065F46] dark:text-[#19C37D]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <h3 className="text-base font-semibold">Complaint Submitted Successfully</h3>
          </div>
          <p className="mt-2 text-sm text-[#334155] dark:text-[#CBD5E1]">
            Keep your unique Complaint ID safe to track status updates anytime:
          </p>

          <div className="my-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#0E9F6E]/25 bg-white px-4 py-3.5 dark:border-[#19C37D]/30 dark:bg-[#08151B]">
            <strong className="font-mono text-2xl font-bold tracking-tight text-[#0E9F6E] tabular-nums sm:text-3xl dark:text-[#19C37D]">
              {complaintId}
            </strong>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D] dark:hover:bg-[#16AD6F] whitespace-nowrap cursor-pointer"
            >
              {copyMessage ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copyMessage ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          {submittedLocation && (
            <div className="mb-3 grid gap-2 rounded-lg border border-[#0E9F6E]/20 bg-white/70 px-3.5 py-2.5 text-xs sm:grid-cols-2 dark:border-[#19C37D]/20 dark:bg-[#08151B]/60">
              <div>
                <span className="text-[#64748B] dark:text-[#8A9BB2]">Area / Locality: </span>
                <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {submittedLocation.areaName}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#8A9BB2]">Cross / Street: </span>
                <span className="font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {submittedLocation.crossName}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {copyMessage ? (
              <p className="text-xs font-semibold text-[#065F46] dark:text-[#19C37D]">
                {copyMessage}
              </p>
            ) : (
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Logged with Gram Panchayat Desk · Status: Submitted
              </p>
            )}

            {onTrackId && (
              <button
                type="button"
                onClick={() => onTrackId(complaintId)}
                className="inline-flex min-h-9 items-center rounded-lg border border-[#0284C7]/35 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] transition-colors hover:bg-[#F0F9FF] dark:border-[#38BDF8]/35 dark:bg-[#101B2D] dark:text-[#38BDF8] dark:hover:bg-[#152238] cursor-pointer"
              >
                Track This Complaint
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
