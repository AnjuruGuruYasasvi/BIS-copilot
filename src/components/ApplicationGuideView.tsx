import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { useState } from 'react';
import type { AppView, AuditChecklistStep } from '../types';

interface ApplicationGuideViewProps {
  productName: string;
  standardCode: string;
  checklist: AuditChecklistStep[];
  onBack: () => void;
  onNavigate: (view: AppView) => void;
}

const DEFAULT_MILESTONES: AuditChecklistStep[] = [
  {
    step: 'Fix 2 Clause Gaps',
    status: 'Completed',
    detail: 'Resolve IS 16333 (Part 3) Indian script font rendering documentation and attach renewed NABL ISO/IEC 17025 calibration annex.',
  },
  {
    step: 'BIS Recognized Lab Testing',
    status: 'In Progress',
    detail: 'Submit representative handset samples to a BIS-recognized Indian testing lab for IS 13252 (Part 1) & IS 16333 (Part 3) evaluation (reports valid for 90 days).',
  },
  {
    step: 'Manakonline Form-I Filing',
    status: 'Ready',
    detail: 'Upload Form-I, Authorized Indian Representative (AIR) nomination, trademark authorization, and signed lab reports on the Manakonline CRS portal.',
  },
  {
    step: 'Grant of Registration (R-Number)',
    status: 'Est. 15 Days',
    detail: 'Receive unique CRS 8-digit R-Number upon BIS scrutiny and activate mandatory E-labeling and packaging Standard Mark.',
  },
];

const STEP_REQUIREMENTS: Record<number, string[]> = {
  0: [
    'Verified regional Indic script rendering screenshots (Devanagari + scheduled language)',
    'Updated NABL ISO/IEC 17025 calibration certificate matching lab scope',
    'Device Settings > Regulatory E-label screen artwork',
  ],
  1: [
    '100% electrical & thermal safety testing per IS 13252 (Part 1) / IEC 60950-1',
    'Specific Absorption Rate (SAR ≤ 1.6 W/kg) test annex',
    'Separate CRS R-Number confirmation for bundled battery & power adapter',
  ],
  2: [
    'Manakonline Form-I & Form-III Undertaking',
    'Authorized Indian Representative (AIR) Affidavit & Business License',
    'ISO 9001 Factory Quality Management Certificate & Brand Authorization',
  ],
  3: [
    'BIS Scrutiny & Fee Clearance (₹25,000 processing + registration fees)',
    'Issuance of CRS Grant Letter with R-XXXXXXXX number',
    'Mandatory Standard Mark placement before customs clearance or sale',
  ],
};

export function ApplicationGuideView({
  productName,
  standardCode,
  checklist,
  onBack,
  onNavigate,
}: ApplicationGuideViewProps) {
  const steps = checklist.length >= 4 ? checklist : DEFAULT_MILESTONES;
  const [activeStepIdx, setActiveStepIdx] = useState(0);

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

      <div className="mb-10">
        <p className="font-mono text-xs text-[#A1A1AA] mb-2">
          {productName} — {standardCode}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          BIS CRS Application &amp; Certification Guide
        </h1>
        <p className="mt-2 text-base text-[#A1A1AA]">
          Track your certification milestones from clause remediation through Manakonline Form-I filing and R-Number grant.
        </p>
      </div>

      {/* 4-Step Milestone Tracker */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {steps.map((item, idx) => {
          const isSelected = activeStepIdx === idx;
          const isCompleted = item.status.toLowerCase().includes('completed');
          const isInProgress = item.status.toLowerCase().includes('progress');

          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveStepIdx(idx)}
              className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-white bg-[#171717]'
                  : 'border-white/15 bg-[#111111] hover:border-white/35'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="font-mono text-xs text-[#A1A1AA]">STEP {idx + 1}</span>
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  ) : isInProgress ? (
                    <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  ) : (
                    <FileCheck className="h-4 w-4 text-white/80" aria-hidden="true" />
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-white">{item.step}</h2>
              </div>

              <div className="mt-5 pt-3 border-t border-white/10">
                <span
                  className={`font-mono text-xs font-semibold ${
                    isCompleted
                      ? 'text-emerald-400'
                      : isInProgress
                        ? 'text-amber-400'
                        : 'text-white'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Milestone Action Panel */}
      <div className="mt-8 rounded-2xl border border-white/15 bg-[#111111] p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#A1A1AA]">
              STAGE {activeStepIdx + 1} · {steps[activeStepIdx].status.toUpperCase()}
            </p>
            <h3 className="mt-1.5 font-display text-2xl font-bold text-white">
              {steps[activeStepIdx].step}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
              {steps[activeStepIdx].detail}
            </p>

            <ul className="mt-5 space-y-2.5">
              {(STEP_REQUIREMENTS[activeStepIdx] || STEP_REQUIREMENTS[0]).map((req, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-white/90">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-white/70 shrink-0" aria-hidden="true" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Re-run Compliance Check</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('updates')}
              className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 text-xs font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              View All QCO Updates
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Latest Standard Updates Alert Strip */}
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-amber-500/35 bg-[#12100C] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <AlertCircle className="mt-0.5 h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
              Latest Standard Updates
            </p>
            <p className="mt-1 text-sm text-white">
              QCO Alert: Mobile Phone Handsets require mandatory compliance with both IS 13252 (Part 1) &amp; IS 16333 (Part 3) prior to import or sale in India
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('updates')}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Full QCO Radar</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
