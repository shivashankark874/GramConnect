import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Search, ShieldCheck } from 'lucide-react';
import { Complaint, UserAccount } from '../types/gramconnect';
import ComplaintForm from '../components/ComplaintForm';

interface SubmitComplaintPageProps {
  user: UserAccount | null;
  complaints: Complaint[];
  onComplaintCreated: () => void;
}

export const SubmitComplaintPage: React.FC<SubmitComplaintPageProps> = ({
  user,
  complaints,
  onComplaintCreated,
}) => {
  const navigate = useNavigate();
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Page Header with Back to Home */}
        <div className="flex flex-col gap-4 border-b border-[#D8E2EE] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#1C2E4A]">
          <div>
            <Link
              to="/"
              className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
              Submit a Village Complaint
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
              Report local civic issues directly to the Gram Panchayat digital desk. Enter your
              Area / Locality and Cross / Street name to generate an instant trackable Complaint ID.
            </p>
          </div>

          <Link
            to="/track-complaint"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#CBD8E6] bg-white px-4 py-2 text-xs font-semibold text-[#0B172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-[#243958] dark:bg-[#152238] dark:text-[#F8FAFC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            Track Existing Complaint
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Dedicated Complaint Submission Form */}
          <div className="lg:col-span-8">
            <ComplaintForm
              user={user}
              onComplaintCreated={(newId) => {
                setLastCreatedId(newId);
                onComplaintCreated();
              }}
              onTrackId={(id) => {
                navigate(`/track-complaint?id=${encodeURIComponent(id)}`);
              }}
            />
          </div>

          {/* Helpful Sidebar Guidance */}
          <aside className="space-y-5 lg:col-span-4">
            {lastCreatedId && (
              <div className="rounded-xl border border-[#0E9F6E]/40 bg-[#ECFDF5] p-5 dark:border-[#19C37D]/35 dark:bg-[#0C2621]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0E9F6E] dark:text-[#19C37D]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Latest Submitted ID
                </div>
                <div className="mt-2 font-mono text-lg font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
                  {lastCreatedId}
                </div>
                <Link
                  to={`/track-complaint?id=${encodeURIComponent(lastCreatedId)}`}
                  className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B875D] dark:bg-[#19C37D] dark:text-[#04140D]"
                >
                  <Search className="h-3.5 w-3.5" />
                  Open Live Tracker
                </Link>
              </div>
            )}

            <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <MapPin className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Location Accuracy Guide
              </div>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                <li>• Enter your specific Area or Locality name (e.g., Gandhi Nagar, Lake Road).</li>
                <li>• Mention the Cross number or Street name so field crews locate the spot quickly.</li>
                <li>• Save the generated Complaint ID to check Gram Panchayat remarks anytime.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                <ShieldCheck className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                Village Grievance Desk
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                <div className="rounded-lg border border-[#E5EDF5] bg-[#F8FAFC] p-3 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">Total Logged</div>
                  <div className="mt-1 text-lg font-bold text-[#0B172A] dark:text-[#F8FAFC]">
                    {complaints.length}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E5EDF5] bg-[#F8FAFC] p-3 dark:border-[#1E3250] dark:bg-[#101B2D]">
                  <div className="text-[11px] text-[#64748B] dark:text-[#8A9BB2]">Resolved</div>
                  <div className="mt-1 text-lg font-bold text-[#0E9F6E] dark:text-[#19C37D]">
                    {complaints.filter((c) => c.status === 'resolved').length}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
