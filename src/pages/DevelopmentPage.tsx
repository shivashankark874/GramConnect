import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Wrench,
} from 'lucide-react';
import { Complaint, Language } from '../types/gramconnect';
import { TranslationDictionary } from '../data/translations';
import { DEVELOPMENT_PROJECTS } from '../data/initialData';
import { ProjectDiagram } from '../components/VillageArtwork';
import {
  CategoryBarChart,
  ComplaintStatusDonut,
  WardActivityChart,
} from '../components/AnalyticsCharts';

interface DevelopmentPageProps {
  t: TranslationDictionary;
  lang: Language;
  complaints: Complaint[];
}

export const DevelopmentPage: React.FC<DevelopmentPageProps> = ({
  t,
  lang,
  complaints,
}) => {
  const totalComplaints = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const activeCount = complaints.filter(
    (c) => c.status === 'in_progress' || c.status === 'under_review',
  ).length;
  const totalBudget = DEVELOPMENT_PROJECTS.reduce((sum, p) => sum + p.budgetLakhs, 0);
  const avgProgress =
    DEVELOPMENT_PROJECTS.length > 0
      ? Math.round(
          DEVELOPMENT_PROJECTS.reduce((sum, p) => sum + p.progress, 0) /
            DEVELOPMENT_PROJECTS.length,
        )
      : 0;

  return (
    <main className="page-enter min-h-[calc(100vh-4rem)] bg-[#F4F7FB] px-4 py-10 sm:px-6 lg:px-8 dark:bg-[#080F1C]">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Page Header with Back to Home */}
        <div className="border-b border-[#D8E2EE] pb-6 dark:border-[#1C2E4A]">
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#0E9F6E] transition-colors hover:underline dark:text-[#19C37D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0B172A] sm:text-4xl dark:text-[#F8FAFC]">
            Village Development Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#A7B3C5]">
            Transparent tracking of ongoing Gram Panchayat infrastructure projects, budget
            allocation, and live civic grievance resolution analytics.
          </p>
        </div>

        {/* 4 Summary KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
              <span>Active Works</span>
              <FolderKanban className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
              {DEVELOPMENT_PROJECTS.length}
            </div>
            <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
              ₹{totalBudget}L sanctioned · {avgProgress}% avg
            </div>
          </div>

          <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
              <span>Total Complaints</span>
              <ClipboardList className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
              {totalComplaints}
            </div>
            <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
              Logged across village areas
            </div>
          </div>

          <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
              <span>Resolved</span>
              <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-[#19C37D]" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
              {resolvedCount}
            </div>
            <div className="mt-1 text-xs text-[#64748B] tabular-nums dark:text-[#8A9BB2]">
              {totalComplaints > 0
                ? `${Math.round((resolvedCount / totalComplaints) * 100)}% completion`
                : '0% completion'}
            </div>
          </div>

          <div className="rounded-xl border border-[#D8E2EE] bg-white p-5 dark:border-[#1E3250] dark:bg-[#152238]">
            <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#A7B3C5]">
              <span>Under Active Work</span>
              <Wrench className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#0284C7] tabular-nums dark:text-[#38BDF8]">
              {activeCount}
            </div>
            <div className="mt-1 text-xs text-[#64748B] dark:text-[#8A9BB2]">
              Field inspection & execution
            </div>
          </div>
        </div>

        {/* Live Analytics Charts */}
        <section className="grid gap-6 lg:grid-cols-3">
          <ComplaintStatusDonut complaints={complaints} />
          <WardActivityChart complaints={complaints} />
          <CategoryBarChart complaints={complaints} categoryLabels={t.categoryLabels} />
        </section>

        {/* Ongoing Development Projects */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
              Ongoing Infrastructure Projects
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#A7B3C5]">
              Current completion status, sanctioned budget, and target dates for public works.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {DEVELOPMENT_PROJECTS.map((project) => (
              <article
                key={project.id}
                className="overflow-hidden rounded-2xl border border-[#D8E2EE] bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#152238] dark:shadow-none"
              >
                <div className="h-44 w-full overflow-hidden border-b border-[#E5EDF5] dark:border-[#1E3250]">
                  <ProjectDiagram variant={project.artworkKey} />
                </div>

                <div className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#8A9BB2]">
                    <span className="font-medium text-[#0284C7] dark:text-[#38BDF8]">
                      {project.ward}
                    </span>
                    <span className="font-mono tabular-nums">
                      Budget ₹{project.budgetLakhs}L · Target {project.targetDate}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-[#0B172A] dark:text-[#F8FAFC]">
                    {project.title[lang]}
                  </h3>

                  <p className="mt-1.5 text-xs text-[#475569] dark:text-[#A7B3C5]">
                    {project.phase[lang]}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#475569] dark:text-[#A7B3C5]">Progress</span>
                      <span className="font-mono text-[#0E9F6E] tabular-nums dark:text-[#19C37D]">
                        {project.progress}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#101B2D]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0E9F6E] to-[#0284C7] dark:from-[#19C37D] dark:to-[#38BDF8]"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
