import { ArrowLeft, ArrowRight, Bell, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetchQcoUpdates } from '../api';
import type { AppView, QcoUpdateItem } from '../types';

interface StandardUpdatesViewProps {
  onBack: () => void;
  onNavigate: (view: AppView) => void;
}

const SEVERITY_FILTERS = ['All', 'Critical QCO', 'High Priority', 'Amendment', 'Advisory', 'Compliance Notice'];

export function StandardUpdatesView({ onBack, onNavigate }: StandardUpdatesViewProps) {
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [updates, setUpdates] = useState<QcoUpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetchQcoUpdates(selectedFilter === 'All' ? '' : selectedFilter);
        if (active) {
          setUpdates(res.updates);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load QCO updates.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedFilter]);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 lg:px-12 lg:py-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Workspace</span>
      </button>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Standard Updates &amp; QCO Radar
          </h1>
          <p className="mt-2 text-base text-[#A1A1AA]">
            Track Quality Control Orders, Gazette notifications, and BIS compliance transition deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('standards')}
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Search Standards</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Filter Controls */}
      <div className="mb-8 flex flex-wrap gap-2">
        {SEVERITY_FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setSelectedFilter(filter)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedFilter === filter
                ? 'border-white bg-white text-[#0B0B0B]'
                : 'border-white/15 bg-[#111111] text-[#A1A1AA] hover:border-white/35 hover:text-white'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#111111] p-8 text-sm text-[#A1A1AA]">
          <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
          <span>Loading live QCO notifications...</span>
        </div>
      ) : updates.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-[#111111] p-10 text-center text-sm text-[#A1A1AA]">
          No QCO notifications match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {updates.map((u) => (
            <article
              key={u.id}
              className="rounded-2xl border border-white/15 bg-[#111111] p-6 transition-colors hover:border-white/35"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#A1A1AA]">
                <div className="flex flex-wrap items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                  <span className="font-semibold text-white">{u.severity}</span>
                  <span aria-hidden="true">·</span>
                  <span>{u.standardCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{u.gazetteRef}</span>
                </div>
                <span className="tabular-nums text-white/80">Effective: {u.effectiveDate}</span>
              </div>

              <h2 className="mt-3 font-display text-xl font-bold text-white">{u.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{u.summary}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-[#A1A1AA]">
                <span>
                  <strong className="text-white font-medium">Ministry:</strong> {u.ministry} ·{' '}
                  <strong className="text-white font-medium">Impacted:</strong> {u.impactProducts}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('audit')}
                  className="inline-flex items-center gap-1.5 font-semibold text-white hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>Check Product Readiness</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
