import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Download, Printer } from 'lucide-react';
import type { AppView, ComplianceAudit } from '../types';

interface AuditResultViewProps {
  audit: ComplianceAudit;
  onBack: () => void;
  onNavigate: (view: AppView) => void;
}

export function AuditResultView({ audit, onBack, onNavigate }: AuditResultViewProps) {
  const score = Math.max(0, Math.min(100, audit.readinessScore));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  const handleDownloadReport = () => {
    const lines = [
      'BIS MITRA — PREDICTIVE COMPLIANCE AUDIT REPORT',
      '====================================================',
      `Product: ${audit.productName}`,
      `Standard(s): ${audit.standardCode}`,
      `Source Document: ${audit.fileName}`,
      `Readiness Score: ${audit.readinessScore} / 100 (${audit.statusLabel})`,
      '',
      'Summary:',
      audit.summary,
      '',
      'Clause Findings:',
      ...audit.findings.map(
        (f, i) =>
          `${i + 1}. [${f.status}] ${f.title}\n   Detail: ${f.detail}\n   Remediation: ${f.remediation}`
      ),
      '',
      'Manakonline Filing Checklist:',
      ...audit.checklist.map((c, i) => `${i + 1}. ${c.step} (${c.status}) — ${c.detail}`),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BIS_Mitra_Audit_${audit.productName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 lg:px-12 lg:py-14">
      <button
        type="button"
        onClick={onBack}
        className="no-print mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Workspace</span>
      </button>

      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#A1A1AA] mb-2">
            Audit Report: {audit.productName} · {audit.fileName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Compliance Readiness &amp; Gap Analysis
          </h1>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Report</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left Card: Score Arc Readout */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="10"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-3xl font-bold tabular-nums text-white">
                  {score} / 100
                </span>
              </div>
            </div>

            <h2 className="mt-4 font-display text-lg font-bold text-white">
              {audit.statusLabel}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
              {audit.summary}
            </p>
          </div>

          <div className="no-print mt-8 space-y-3 border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer"
            >
              <span>View Application Guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Card: Itemized Clause Status Rows */}
        <div className="lg:col-span-7 rounded-2xl border border-white/15 bg-[#111111] p-7">
          <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-xl font-bold text-white">
              Itemized Clause Evaluation
            </h2>
            <span className="font-mono text-xs text-[#A1A1AA]">{audit.standardCode}</span>
          </div>

          <div className="space-y-4">
            {audit.findings.map((finding, idx) => {
              const isPass = finding.status === 'PASS';
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-white/12 bg-[#0B0B0B] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {isPass ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 text-amber-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-white">
                          <span
                            className={`mr-2 font-mono text-xs ${
                              isPass ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            [{finding.status}]
                          </span>
                          {finding.title}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                          {finding.detail}
                        </p>
                        {!isPass && (
                          <p className="mt-2 font-mono text-xs text-white/90">
                            Remediation: {finding.remediation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
