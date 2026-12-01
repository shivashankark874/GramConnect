import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Loader2, Search } from 'lucide-react';
import { Complaint, ComplaintStatus, UserAccount } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { findComplaintByIdInFirestore } from '../services/complaintService';
import { copyTextToClipboard } from '../utils/complaintId';
import { getComplaintArea, getComplaintCross } from '../utils/complaintLocation';
import ComplaintForm from './ComplaintForm';

interface ComplaintsPageProps {
  t: TranslationDictionary;
  user: UserAccount | null;
  complaints: Complaint[];
  initialTrackId?: string;
  focusSection?: 'form' | 'track';
  onComplaintCreated: () => void;
  onBackHome: () => void;
}

const STATUS_ORDER: ComplaintStatus[] = ['pending', 'under_review', 'in_progress', 'resolved'];

export const ComplaintsPage: React.FC<ComplaintsPageProps> = ({
  t,
  user,
  complaints,
  initialTrackId = '',
  focusSection = 'form',
  onComplaintCreated,
  onBackHome,
}) => {
  const [trackQuery, setTrackQuery] = useState(initialTrackId);
  const [trackedId, setTrackedId] = useState<string>(initialTrackId || (complaints[0]?.id ?? ''));
  const [remoteComplaint, setRemoteComplaint] = useState<Complaint | null>(null);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTrackId) {
      setTrackQuery(initialTrackId);
      setTrackedId(initialTrackId);
      setRemoteComplaint(null);
      setNotFound(false);
    }
  }, [initialTrackId]);

  useEffect(() => {
    if (focusSection === 'track') {
      requestAnimationFrame(() => {
        document
          .getElementById('track-complaint-panel')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [focusSection]);

  const trackedComplaint = useMemo(() => {
    if (remoteComplaint && remoteComplaint.id.toUpperCase() === trackedId.toUpperCase()) {
      return remoteComplaint;
    }
    return (
      complaints.find((c) => c.id.toUpperCase() === trackedId.trim().toUpperCase()) ?? null
    );
  }, [complaints, trackedId, remoteComplaint]);

  const handleTrackSearch = async (e?: React.FormEvent, overrideId?: string) => {
    if (e) e.preventDefault();
    const cleaned = (overrideId ?? trackQuery).trim().toUpperCase();
    if (!cleaned) return;

    setNotFound(false);
    setRemoteComplaint(null);

    const localMatch = complaints.find((c) => c.id.toUpperCase() === cleaned);
    if (localMatch) {
      setTrackedId(localMatch.id);
      return;
    }

    setSearching(true);
    try {
      const firestoreMatch = await findComplaintByIdInFirestore(cleaned);
      if (firestoreMatch) {
        setRemoteComplaint(firestoreMatch);
        setTrackedId(firestoreMatch.id);
      } else {
        setTrackedId('');
        setNotFound(true);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleCopy = async (id: string) => {
    const ok = await copyTextToClipboard(id);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    }
  };

  const activeStep = trackedComplaint ? STATUS_ORDER.indexOf(trackedComplaint.status) : -1;

  const statusColorClass = (status: ComplaintStatus) => {
    if (status === 'resolved') return 'text-[#0E9F6E] dark:text-[#19C37D]';
    if (status === 'in_progress') return 'text-[#0284C7] dark:text-[#38BDF8]';
    if (status === 'under_review') return 'text-[#4F46E5] dark:text-[#818CF8]';
    return 'text-[#B45309] dark:text-[#F59E0B]';
  };

  return (
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Top Page Header */}
        <div className="flex flex-col gap-4 border-b border-[#D8E2EE] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#1C2E4A]">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </button>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
              Village Complaints & Live Tracking
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
              Submit a new civic grievance to receive an instant Complaint ID, or enter an existing
              ID to monitor resolution progress and Gram Panchayat remarks.
            </p>
          </div>

          <div className="flex items-center gap-6 font-mono text-xs text-[#475569] tabular-nums dark:text-[#A7B3C5]">
            <div>
              <div className="text-[11px]">Logged</div>
              <div className="mt-0.5 text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                {complaints.length}
              </div>
            </div>
            <div className="h-8 w-px bg-[#D8E2EE] dark:bg-[#1E3250]" />
            <div>
              <div className="text-[11px]">Resolved</div>
              <div className="mt-0.5 text-lg font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
                {complaints.filter((c) => c.status === 'resolved').length}
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Interactive Workspace: Submit Form + Live Tracker */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <ComplaintForm
              user={user}
              onComplaintCreated={(newId) => {
                onComplaintCreated();
                setTrackQuery(newId);
                setTrackedId(newId);
                setNotFound(false);
              }}
              onTrackId={(id) => {
                setTrackQuery(id);
                void handleTrackSearch(undefined, id);
                document
                  .getElementById('track-complaint-panel')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          </div>

          {/* LIVE TRACK COMPLAINT PANEL */}
          <section
            id="track-complaint-panel"
            className="rounded-xl border border-[#D8E2EE] bg-white p-6 shadow-xs sm:p-7 lg:col-span-5 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none"
          >
            <div className="border-b border-[#E5EDF5] pb-4 dark:border-[#1E3250]">
              <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Track Complaint Status
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Enter your unique Complaint ID to inspect stage progress and official remarks.
              </p>
            </div>

            <form onSubmit={handleTrackSearch} className="mt-5 flex gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#7E90A8]" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => {
                    setTrackQuery(e.target.value);
                    setNotFound(false);
                  }}
                  placeholder="e.g. GC-2026-00125"
                  aria-label="Enter Complaint ID"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm text-[#0B172A] caret-[#0B172A] placeholder:text-[#64748B] focus:border-[#0284C7] focus:bg-white dark:border-[#40516A] dark:bg-[#172235] dark:text-white dark:caret-white dark:placeholder:text-[#AAB6C8] dark:focus:border-[#38BDF8] dark:focus:bg-[#1C2B42]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#38BDF8] dark:text-[#04131E] dark:hover:bg-[#7DD3FC] whitespace-nowrap cursor-pointer"
              >
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}
              </button>
            </form>

            {notFound && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/10 dark:text-red-300"
              >
                No complaint matched that ID. Double-check the reference number (for example{' '}
                <span className="font-mono">{complaints[0]?.id ?? 'GC-2026-00101'}</span>).
              </div>
            )}

            {trackedComplaint && (
              <div className="mt-5 rounded-xl border border-[#D8E2EE] bg-[#F8FAFC] p-5 dark:border-[#223654] dark:bg-[#101B2D]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-[#1E3250]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                      {trackedComplaint.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(trackedComplaint.id)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0B172A] dark:text-[#94A3B8] dark:hover:bg-[#1C2F4C] dark:hover:text-[#F8FAFC] cursor-pointer"
                      aria-label={`Copy ${trackedComplaint.id}`}
                    >
                      {copiedId === trackedComplaint.id ? (
                        <Check className="h-3.5 w-3.5 text-[#19C37D]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <span className={`text-xs font-semibold ${statusColorClass(trackedComplaint.status)}`}>
                    {t.statusLabels[trackedComplaint.status]}
                  </span>
                </div>

                <div className="mt-3.5 space-y-2.5 text-sm">
                  <div className="grid gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs sm:grid-cols-2 dark:border-[#1E3250] dark:bg-[#0D1727]">
                    <div>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                        Area / Locality
                      </span>
                      <span className="mt-0.5 block font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                        {getComplaintArea(trackedComplaint)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#8A9BB2]">
                        Cross / Street
                      </span>
                      <span className="mt-0.5 block font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                        {getComplaintCross(trackedComplaint)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                    {trackedComplaint.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
                    <span>{t.categoryLabels[trackedComplaint.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trackedComplaint.citizenName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Logged {trackedComplaint.submittedAt}</span>
                  </div>
                </div>

                {/* 4-Stage Progress Stepper */}
                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#E2E8F0] pt-4 sm:grid-cols-4 dark:border-[#1E3250]">
                  {STATUS_ORDER.map((step, idx) => {
                    const done = idx <= activeStep;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            done
                              ? 'bg-[#0E9F6E] dark:bg-[#19C37D]'
                              : 'bg-[#DCE5EE] dark:bg-[#1E3250]'
                          }`}
                        />
                        <div
                          className={`text-[11px] font-medium ${
                            done
                              ? 'text-[#0B172A] dark:text-[#F8FAFC]'
                              : 'text-[#64748B] dark:text-[#687C99]'
                          }`}
                        >
                          {t.statusLabels[step]}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-[#E2E8F0] pt-3.5 dark:border-[#1E3250]">
                  <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    Gram Panchayat Remarks
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                    {trackedComplaint.adminRemark}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RECENT VILLAGE COMPLAINTS LOG */}
        <section className="rounded-xl border border-[#D8E2EE] bg-white p-6 shadow-xs sm:p-7 dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                Recent Village Complaints
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
                Click any Complaint ID to inspect its live progress and Gram Panchayat remarks.
              </p>
            </div>
            <span className="font-mono text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
              Showing {complaints.length} records
            </span>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8E2EE] bg-[#F4F7FB] text-xs font-semibold text-[#475569] dark:border-[#1E3250] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                  <th className="px-4 py-3">Complaint ID</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Area / Locality</th>
                  <th className="px-4 py-3">Cross / Street</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EDF5] dark:divide-[#1E3250]">
                {complaints.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#192842]"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0E9F6E] tabular-nums whitespace-nowrap dark:text-[#19C37D]">
                      {item.id}
                      <div className="mt-0.5 font-sans font-normal text-[#64748B] dark:text-[#8A9BB2]">
                        {item.citizenName}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#0B172A] whitespace-nowrap dark:text-[#F8FAFC]">
                      {t.categoryLabels[item.category]}
                    </td>
                    <td className="px-4 py-3.5 text-sm font-medium text-[#0B172A] dark:text-[#F8FAFC]">
                      {getComplaintArea(item)}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#334155] dark:text-[#CBD5E1]">
                      {getComplaintCross(item)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap dark:text-[#A7B3C5]">
                      {item.submittedAt}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`text-xs font-semibold ${statusColorClass(item.status)}`}>
                        {t.statusLabels[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setTrackQuery(item.id);
                          setTrackedId(item.id);
                          setNotFound(false);
                          document
                            .getElementById('track-complaint-panel')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className="text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8] cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
