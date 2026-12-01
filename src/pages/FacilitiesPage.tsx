import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Phone } from 'lucide-react';
import { Language, PublicFacility } from '../types/gramconnect';
import { PUBLIC_FACILITIES } from '../data/initialData';

interface FacilitiesPageProps {
  lang: Language;
}

const FACILITY_FILTERS: { id: 'all' | PublicFacility['category']; label: string }[] = [
  { id: 'all', label: 'All Facilities' },
  { id: 'education', label: 'Education' },
  { id: 'healthcare', label: 'Healthcare' },
  { id: 'civic', label: 'Civic Office' },
  { id: 'essential', label: 'Essential' },
];

export const FacilitiesPage: React.FC<FacilitiesPageProps> = ({ lang }) => {
  const [filter, setFilter] = useState<'all' | PublicFacility['category']>('all');

  const facilities = useMemo(() => {
    if (filter === 'all') return PUBLIC_FACILITIES;
    return PUBLIC_FACILITIES.filter((item) => item.category === filter);
  }, [filter]);

  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="border-b border-[#D8E2EE] pb-6 dark:border-[#1C2E4A]">
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
            Village Public Facilities Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
            Verified timings, landmarks, and direct contact numbers for schools, healthcare
            centers, civic offices, and essential rural services.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {FACILITY_FILTERS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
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

        {/* Facility Cards Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <article
              key={facility.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D8E2EE] bg-white p-6 shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                  <span className="font-semibold text-[#0284C7] capitalize dark:text-[#38BDF8]">
                    {facility.category === 'civic' ? 'Civic Office' : facility.category}
                  </span>
                  <span>{facility.ward}</span>
                </div>

                <h2 className="mt-2.5 font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                  {facility.name[lang]}
                </h2>

                <div className="mt-4 space-y-2.5 text-xs text-[#475569] dark:text-[#A7B3C5]">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E9F6E] dark:text-[#19C37D]" />
                    <span>{facility.landmark[lang]}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>{facility.hours}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E5EDF5] pt-4 text-xs dark:border-[#1E3250]">
                <span className="text-[#64748B] dark:text-[#8A9BB2]">Contact</span>
                <a
                  href={`tel:${facility.contact.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0E9F6E] hover:underline dark:text-[#19C37D]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {facility.contact}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
};
