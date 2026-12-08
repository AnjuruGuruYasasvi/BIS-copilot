import { ArrowRight, Bell, BookOpen, Compass, FileCheck2, Search } from 'lucide-react';
import type { AppView, AuthUser, ComplianceAudit } from '../types';

interface WorkspaceViewProps {
  user: AuthUser;
  audits: ComplianceAudit[];
  onNavigate: (view: AppView) => void;
  onSelectAudit: (audit: ComplianceAudit) => void;
}

export function WorkspaceView({ user, audits, onNavigate, onSelectAudit }: WorkspaceViewProps) {
  const workflows: Array<{
    view: AppView;
    title: string;
    description: string;
    icon: typeof Search;
  }> = [
    {
      view: 'standards',
      title: 'Find Standards',
      description: 'Identify applicable IS/IEC standards for your product',
      icon: Compass,
    },
    {
      view: 'audit',
      title: 'Check Compliance',
      description: 'Upload specs or test reports for AI gap analysis',
      icon: FileCheck2,
    },
    {
      view: 'guide',
      title: 'Application Guide',
      description: 'Step-by-step BIS ISI & CRS portal filing roadmap',
      icon: BookOpen,
    },
    {
      view: 'updates',
      title: 'Standard Updates',
      description: 'Track latest QCO deadlines & amendments',
      icon: Bell,
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-12 lg:px-12 lg:py-16">
      <div className="mb-10">
        <p className="font-mono text-xs text-[#A1A1AA] mb-2">
          WORKSPACE · {user.name}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
          What would you like to do today?
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Select a compliance workflow to begin.
        </p>
      </div>

      {/* 2x2 High-Contrast Workflow Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {workflows.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-8 text-left transition-colors duration-200 hover:border-white/45 hover:bg-[#151515] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <div>
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#0B0B0B]">
                  <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.description}
                </p>
              </div>
              <div className="mt-8 flex items-center gap-2 text-xs font-semibold text-white">
                <span>Open Workflow</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Recent Audits History (when present) */}
      {audits.length > 0 && (
        <section className="mt-14 border-t border-white/15 pt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Recent Compliance Audits</h2>
              <p className="text-xs text-[#A1A1AA]">Click any saved audit report to review clause findings.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              New Audit
            </button>
          </div>

          <div className="divide-y divide-white/10 rounded-2xl border border-white/15 bg-[#111111]">
            {audits.slice(0, 5).map((audit) => (
              <button
                key={audit.id}
                type="button"
                onClick={() => onSelectAudit(audit)}
                className="flex w-full flex-col gap-2 px-6 py-4 text-left hover:bg-white/[0.03] transition-colors sm:flex-row sm:items-center sm:justify-between cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {audit.productName} — {audit.fileName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#A1A1AA]">
                    {audit.standardCode}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-white">
                    {audit.readinessScore} / 100
                  </span>
                  <span className="text-xs text-[#A1A1AA]">{audit.statusLabel}</span>
                  <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
