import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Calendar, Megaphone } from 'lucide-react';
import { Announcement, AnnouncementCategory, Language } from '../types/gramconnect';

interface AnnouncementsPageProps {
  lang: Language;
  announcements: Announcement[];
}

const CATEGORY_FILTERS: { id: 'all' | AnnouncementCategory; label: string }[] = [
  { id: 'all', label: 'All Notices' },
  { id: 'gram_sabha', label: 'Gram Sabha' },
  { id: 'water', label: 'Water Supply' },
  { id: 'cleanliness', label: 'Cleanliness' },
  { id: 'scheme', label: 'Schemes' },
  { id: 'general', label: 'General' },
];

export const AnnouncementsPage: React.FC<AnnouncementsPageProps> = ({
  lang,
  announcements,
}) => {
  const [category, setCategory] = useState<'all' | AnnouncementCategory>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);

  const filtered = useMemo(() => {
    return announcements.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (urgentOnly && !item.urgent) return false;
      return true;
    });
  }, [announcements, category, urgentOnly]);

  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="border-b border-[#D8E2EE] pb-6 dark:border-[#1C2E4A]">
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
            Village Announcements & Public Notices
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
            Official updates published directly by the Gram Panchayat Office, covering meetings,
            utility schedules, sanitation drives, and welfare camps.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_FILTERS.map((opt) => {
              const active = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`min-h-9 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#0E9F6E] bg-[#0E9F6E] text-white dark:border-[#19C37D] dark:bg-[#19C37D] dark:text-[#04140D]'
                      : 'border-[#D8E2EE] bg-white text-[#475569] hover:border-[#0284C7] hover:text-[#0B172A] dark:border-[#243958] dark:bg-[#152238] dark:text-[#A7B3C5] dark:hover:border-[#38BDF8] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={urgentOnly}
              onChange={(e) => setUrgentOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0E9F6E]"
            />
            Priority notices only
          </label>
        </div>

        {/* Announcement Feed */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#D8E2EE] bg-white p-8 text-center text-sm text-[#475569] dark:border-[#1E3250] dark:bg-[#152238] dark:text-[#A7B3C5]">
            No village announcements match your selected filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border bg-white p-6 shadow-xs dark:bg-[#152238] dark:shadow-none ${
                  item.urgent
                    ? 'border-amber-400/60 dark:border-amber-500/45'
                    : 'border-[#D8E2EE] dark:border-[#1E3250]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.urgent ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Priority Notice
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                        <Megaphone className="h-3.5 w-3.5" />
                        Gram Panchayat Update
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{item.wardScope}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {item.publishedAt}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {item.title[lang]}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                  {item.summary[lang]}
                </p>

                <div className="mt-4 border-t border-[#E5EDF5] pt-3 text-xs text-[#64748B] dark:border-[#1E3250] dark:text-[#8A9BB2]">
                  Published by <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">{item.publishedBy}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
