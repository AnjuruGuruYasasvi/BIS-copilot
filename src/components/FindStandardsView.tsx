import { ArrowLeft, ArrowRight, Loader2, Search, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiSearchStandards } from '../api';
import type { AppView, StandardItem } from '../types';

interface FindStandardsViewProps {
  onBack: () => void;
  onSelectForAudit: (productName: string, standardCode: string, testingParams: string[]) => void;
  onNavigate: (view: AppView) => void;
}

export function FindStandardsView({
  onBack,
  onSelectForAudit,
  onNavigate,
}: FindStandardsViewProps) {
  const [query, setQuery] = useState('Mobile Phone');
  const [standards, setStandards] = useState<StandardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<StandardItem | null>(null);

  const runSearch = async (searchQuery: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiSearchStandards(searchQuery);
      setStandards(data.standards);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search BIS standards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('Mobile Phone');
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const quickQueries = ['Mobile Phone', 'Lithium Battery', 'Power Adapters', 'LED Luminaires', 'Steel', 'Toys'];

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

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Find Applicable BIS Standards
        </h1>
        <p className="mt-2 text-base text-[#A1A1AA]">
          Search by product category, IS number, or IEC equivalent to verify mandatory CRS and ISI requirements.
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search product (e.g., Mobile Phone, Battery, LED Luminaire, Steel)..."
            aria-label="Search BIS standards by product or IS number"
            className="w-full rounded-xl border border-white/15 bg-[#111111] py-3.5 pl-11 pr-4 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span>Search</span>
        </button>
      </form>

      {/* Quick Category Buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#A1A1AA] mr-1">Common products:</span>
        {quickQueries.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setQuery(item);
              void runSearch(item);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              query.toLowerCase() === item.toLowerCase()
                ? 'border-white bg-white text-[#0B0B0B]'
                : 'border-white/15 bg-[#111111] text-[#A1A1AA] hover:border-white/35 hover:text-white'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          {error}
        </div>
      )}

      {/* Results */}
      <div className="mt-8 space-y-5">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-44 animate-pulse rounded-2xl border border-white/10 bg-[#111111]"
              />
            ))}
          </div>
        ) : standards.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-[#111111] p-10 text-center">
            <p className="text-base font-semibold text-white">No matching Indian Standards found for &ldquo;{query}&rdquo;.</p>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Try searching &ldquo;Mobile Phone&rdquo;, &ldquo;Battery&rdquo;, &ldquo;LED&rdquo;, or ask BIS Copilot for custom product classification.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('Mobile Phone');
                void runSearch('Mobile Phone');
              }}
              className="mt-5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer"
            >
              Show Mobile Phone Standards
            </button>
          </div>
        ) : (
          standards.map((std) => (
            <article
              key={std.id}
              className="rounded-2xl border border-white/15 bg-[#111111] p-7 transition-colors hover:border-white/30"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#A1A1AA]">
                <span className="text-white font-semibold">{std.scheme}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">{std.qcoStatus}</span>
                <span aria-hidden="true">·</span>
                <span>{std.category}</span>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white">
                {std.code}
              </h2>
              <p className="mt-1 text-base font-medium text-white/90">{std.title}</p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#A1A1AA]">{std.summary}</p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setSelectedStandard(std)}
                  className="rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
                >
                  View Standard Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const isMobile = std.category.toLowerCase().includes('mobile');
                    const displayCode = isMobile ? 'IS 13252 (Part 1) & IS 16333 (Part 3)' : std.code;
                    onSelectForAudit(std.category, displayCode, std.testingParams);
                    onNavigate('audit');
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Check Compliance</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Standard Details Modal */}
      {selectedStandard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="std-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/20 bg-[#111111] p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-xs text-[#A1A1AA]">
                  {selectedStandard.scheme} · {selectedStandard.qcoStatus}
                </p>
                <h2 id="std-modal-title" className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedStandard.code}
                </h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">{selectedStandard.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStandard(null)}
                aria-label="Close standard details"
                className="rounded-lg border border-white/15 p-2 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                  QCO &amp; Regulatory Scope
                </h3>
                <p className="mt-1.5 text-white/90 leading-relaxed">{selectedStandard.summary}</p>
                <p className="mt-2 font-mono text-xs text-[#A1A1AA]">
                  Order: {selectedStandard.qcoNumber} · Effective: {selectedStandard.effectiveDate}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                  Mandatory Test Clauses
                </h3>
                <div className="mt-2 space-y-2.5">
                  {selectedStandard.clauses.map((c, idx) => (
                    <div key={idx} className="rounded-xl border border-white/10 bg-[#0B0B0B] p-3.5">
                      <p className="font-mono text-xs font-semibold text-white">
                        {c.clause} — {c.title}
                      </p>
                      <p className="mt-1 text-xs text-[#A1A1AA]">{c.requirement}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0B0B0B] p-4">
                  <h4 className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                    Lab Requirements
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/90">
                    {selectedStandard.labRequirements}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0B0B] p-4">
                  <h4 className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                    Standard Mark &amp; Labeling
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/90">
                    {selectedStandard.markingRules}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => setSelectedStandard(null)}
                className="rounded-full border border-white/20 px-5 py-2.5 text-xs font-medium text-white hover:border-white/40 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const isMobile = selectedStandard.category.toLowerCase().includes('mobile');
                  const displayCode = isMobile
                    ? 'IS 13252 (Part 1) & IS 16333 (Part 3)'
                    : selectedStandard.code;
                  onSelectForAudit(selectedStandard.category, displayCode, selectedStandard.testingParams);
                  setSelectedStandard(null);
                  onNavigate('audit');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 cursor-pointer"
              >
                <span>Check Compliance</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
