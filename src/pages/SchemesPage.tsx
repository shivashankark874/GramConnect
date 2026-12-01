import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronUp, FileCheck2 } from 'lucide-react';
import { GovernmentScheme, Language } from '../types/gramconnect';
import { GOVERNMENT_SCHEMES } from '../data/initialData';

interface SchemesPageProps {
  lang: Language;
}

const CATEGORY_OPTIONS: { id: 'all' | GovernmentScheme['category']; label: string }[] = [
  { id: 'all', label: 'All Schemes' },
  { id: 'water', label: 'Water' },
  { id: 'housing', label: 'Housing' },
  { id: 'employment', label: 'Employment' },
  { id: 'agriculture', label: 'Agriculture' },
  { id: 'welfare', label: 'Welfare' },
];

export const SchemesPage: React.FC<SchemesPageProps> = ({ lang }) => {
  const [category, setCategory] = useState<'all' | GovernmentScheme['category']>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    GOVERNMENT_SCHEMES[0]?.id ?? null,
  );

  const filteredSchemes = useMemo(() => {
    if (category === 'all') return GOVERNMENT_SCHEMES;
    return GOVERNMENT_SCHEMES.filter((s) => s.category === category);
  }, [category]);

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
            Government Schemes & Rural Welfare
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
            Explore central and state schemes available through the Gram Panchayat office, including
            eligibility criteria and required documents.
          </p>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_OPTIONS.map((opt) => {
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

        {/* Expandable Scheme Cards */}
        <div className="space-y-4">
          {filteredSchemes.map((scheme) => {
            const isOpen = expandedId === scheme.id;
            return (
              <article
                key={scheme.id}
                className="overflow-hidden rounded-2xl border border-[#D8E2EE] bg-white shadow-xs transition-colors dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : scheme.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-4 p-6 text-left cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
                      {scheme.department[lang]}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                      {scheme.name[lang]}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                      {scheme.benefit[lang]}
                    </p>
                  </div>
                  <span className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D8E2EE] bg-[#F8FAFC] text-[#475569] dark:border-[#243958] dark:bg-[#101B2D] dark:text-[#A7B3C5]">
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-[#E5EDF5] bg-[#F8FAFC] px-6 py-5 dark:border-[#1E3250] dark:bg-[#101B2D]">
                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <h3 className="text-xs font-semibold tracking-wide text-[#0B172A] uppercase dark:text-[#F8FAFC]">
                          Eligibility
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#A7B3C5]">
                          {scheme.eligibility[lang]}
                        </p>
                      </div>

                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#0B172A] uppercase dark:text-[#F8FAFC]">
                          <FileCheck2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
                          Required Documents
                        </h3>
                        <ul className="mt-2 space-y-1.5 text-sm text-[#475569] dark:text-[#A7B3C5]">
                          {scheme.documents.map((doc) => (
                            <li key={doc}>• {doc}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
};
