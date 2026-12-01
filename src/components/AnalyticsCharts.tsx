import React from 'react';
import { Complaint, ComplaintCategory } from '../types/gramconnect';
import { getComplaintArea } from '../utils/complaintLocation';

interface StatusDonutProps {
  complaints: Complaint[];
  title?: string;
}

export const ComplaintStatusDonut: React.FC<StatusDonutProps> = ({
  complaints,
  title = 'Resolution Status Breakdown',
}) => {
  const total = complaints.length;
  const submitted = complaints.filter((c) => c.status === 'pending').length;
  const underReview = complaints.filter((c) => c.status === 'under_review').length;
  const inProgress = complaints.filter((c) => c.status === 'in_progress').length;
  const resolved = complaints.filter((c) => c.status === 'resolved').length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const segments = [
    { label: 'Resolved', count: resolved, color: '#19C37D', textClass: 'text-[#0E9F6E] dark:text-[#19C37D]' },
    { label: 'In Progress', count: inProgress, color: '#38BDF8', textClass: 'text-[#0284C7] dark:text-[#38BDF8]' },
    { label: 'Under Review', count: underReview, color: '#818CF8', textClass: 'text-[#4F46E5] dark:text-[#818CF8]' },
    { label: 'Pending', count: submitted, color: '#F59E0B', textClass: 'text-[#B45309] dark:text-[#F59E0B]' },
  ];

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  return (
    <div className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">{title}</h3>
        <span className="font-mono text-xs text-[#475569] tabular-nums dark:text-[#A7B3C5]">
          {total} total
        </span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" role="img" aria-label="Complaint status distribution chart">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              className="text-[#E6EEF6] dark:text-[#1E3250]"
            />
            {total > 0 &&
              segments.map((seg) => {
                if (seg.count === 0) return null;
                const fraction = seg.count / total;
                const dashLength = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${Math.max(dashLength - 2, 1)} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                    className="transition-all duration-300"
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-2xl font-bold text-[#0B172A] tabular-nums dark:text-[#F8FAFC]">
              {resolutionRate}%
            </span>
            <span className="text-[11px] font-medium text-[#475569] dark:text-[#A7B3C5]">
              Resolved
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-3">
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
            return (
              <div key={seg.label} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                    {seg.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className={`font-semibold ${seg.textClass}`}>{seg.count}</span>
                  <span className="text-[#64748B] dark:text-[#7E90A8] w-9 text-right">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CategoryBarChartProps {
  complaints: Complaint[];
  categoryLabels: Record<ComplaintCategory, string>;
  title?: string;
}

export const CategoryBarChart: React.FC<CategoryBarChartProps> = ({
  complaints,
  categoryLabels,
  title = 'Complaints by Category',
}) => {
  const categories: ComplaintCategory[] = [
    'water',
    'road',
    'drainage',
    'streetlight',
    'sanitation',
    'other',
  ];

  const rows = categories.map((cat) => ({
    cat,
    label: categoryLabels[cat],
    count: complaints.filter((c) => c.category === cat).length,
  }));

  const maxCount = Math.max(1, ...rows.map((r) => r.count));
  const total = complaints.length;

  return (
    <div className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">{title}</h3>
        <span className="text-xs text-[#475569] dark:text-[#A7B3C5]">Live distribution</span>
      </div>

      <div className="mt-5 space-y-3.5">
        {rows.map((row, idx) => {
          const widthPct = Math.round((row.count / maxCount) * 100);
          const sharePct = total > 0 ? Math.round((row.count / total) * 100) : 0;
          const barGradient =
            idx % 2 === 0
              ? 'bg-[#0E9F6E] dark:bg-[#19C37D]'
              : 'bg-[#0284C7] dark:bg-[#38BDF8]';
          return (
            <div key={row.cat}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#1E293B] dark:text-[#E2E8F0]">{row.label}</span>
                <span className="font-mono text-[#475569] tabular-nums dark:text-[#A7B3C5]">
                  {row.count} ({sharePct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EFF6] dark:bg-[#0D1727]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barGradient}`}
                  style={{ width: `${row.count > 0 ? Math.max(widthPct, 6) : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface WardActivityChartProps {
  complaints: Complaint[];
  title?: string;
}

export const WardActivityChart: React.FC<WardActivityChartProps> = ({
  complaints,
  title = 'Area / Locality Grievance Volume',
}) => {
  const areaMap = new Map<string, { area: string; total: number; resolved: number }>();

  complaints.forEach((c) => {
    const area = getComplaintArea(c);
    const key = area.toLowerCase();
    const existing = areaMap.get(key) ?? { area, total: 0, resolved: 0 };
    existing.total += 1;
    if (c.status === 'resolved') {
      existing.resolved += 1;
    }
    areaMap.set(key, existing);
  });

  const data = Array.from(areaMap.values())
    .sort((a, b) => b.total - a.total || a.area.localeCompare(b.area))
    .slice(0, 6);

  const maxVal = Math.max(1, ...data.map((d) => d.total));

  return (
    <div className="rounded-xl border border-[#D8E2EE] bg-white p-6 dark:border-[#1E3250] dark:bg-[#152238]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#0B172A] dark:text-[#F8FAFC]">{title}</h3>
        <div className="flex items-center gap-3 text-[11px] text-[#475569] dark:text-[#A7B3C5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#0284C7] dark:bg-[#38BDF8]" />
            Logged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#0E9F6E] dark:bg-[#19C37D]" />
            Resolved
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="mt-6 text-sm text-[#64748B] dark:text-[#8A9BB2]">
          No area grievance records logged yet.
        </p>
      ) : (
        <div className="mt-5 space-y-3.5">
          {data.map((d) => {
            const totalW = Math.max(Math.round((d.total / maxVal) * 100), 8);
            const resolvedW =
              d.resolved > 0 ? Math.max(Math.round((d.resolved / maxVal) * 100), 6) : 0;

            return (
              <div key={d.area}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[#1E293B] dark:text-[#E2E8F0]">
                    {d.area}
                  </span>
                  <span className="shrink-0 font-mono text-[#475569] tabular-nums dark:text-[#A7B3C5]">
                    {d.resolved}/{d.total} resolved
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EFF6] dark:bg-[#0D1727]">
                    <div
                      title={`${d.area}: ${d.total} logged`}
                      className="h-full rounded-full bg-[#0284C7] transition-all duration-300 dark:bg-[#38BDF8]"
                      style={{ width: `${totalW}%` }}
                    />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8EFF6] dark:bg-[#0D1727]">
                    <div
                      title={`${d.area}: ${d.resolved} resolved`}
                      className="h-full rounded-full bg-[#0E9F6E] transition-all duration-300 dark:bg-[#19C37D]"
                      style={{ width: `${resolvedW}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
