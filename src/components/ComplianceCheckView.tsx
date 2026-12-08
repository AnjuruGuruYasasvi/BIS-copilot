import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { apiRunComplianceAudit } from '../api';
import type { ComplianceAudit } from '../types';

interface ComplianceCheckViewProps {
  authToken: string | null;
  productName: string;
  standardCode: string;
  testingParams: string[];
  onBack: () => void;
  onAuditCompleted: (audit: ComplianceAudit) => void;
}

const DEFAULT_MOBILE_PARAMS = [
  'Clause 4.5 & 5.2: Electrical Safety, Thermal & Isolation (IS 13252 Part 1)',
  'IS 16333 (Part 3): Indian Language Input & Display Support',
  'SAR Compliance: Specific Absorption Rate (≤ 1.6 W/kg)',
  'BIS Standard Mark (CRS R-Number) & NABL Lab Report',
];

export function ComplianceCheckView({
  authToken,
  productName,
  standardCode,
  testingParams,
  onBack,
  onAuditCompleted,
}: ComplianceCheckViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [usingSample, setUsingSample] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paramsToDisplay = testingParams.length > 0 ? testingParams : DEFAULT_MOBILE_PARAMS;

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUsingSample(false);
      setError(null);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUsingSample(false);
      setError(null);
    }
  };

  const handleLoadSample = () => {
    setSelectedFile(null);
    setUsingSample(true);
    setError(null);
  };

  const handleRunAudit = async () => {
    if (!selectedFile && !usingSample) {
      setError('Upload a test report or load the sample Mobile Phone report first.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiRunComplianceAudit({
        token: authToken,
        productName,
        standardCode,
        useSample: usingSample,
        file: selectedFile,
      });
      onAuditCompleted(data.audit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Predictive compliance audit failed.');
    } finally {
      setLoading(false);
    }
  };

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
        <span className="inline-block rounded-lg border border-white/20 bg-[#141414] px-3 py-1 font-mono text-xs text-white">
          {standardCode}
        </span>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Compliance Check — {productName}
        </h1>
        <p className="mt-2 text-base text-[#A1A1AA]">
          Upload your NABL test report or product compliance specification for automated clause-by-clause gap analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left Side: Dropzone + Sample Option + Run Audit CTA */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-7">
          <div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex min-h-[230px] flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-white bg-white/[0.06]'
                  : 'border-white/25 bg-[#0B0B0B] hover:border-white/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.csv,.json,.png,.jpg,.jpeg,.webp"
                onChange={handleFilePick}
                className="hidden"
              />
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#141414]">
                <Upload className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-white">
                Drop your test report PDF, DOCX, TXT, or image here
              </p>
              <p className="mt-1.5 text-xs text-[#A1A1AA]">
                or click to browse local compliance documents (up to 10 MB)
              </p>
            </div>

            {/* Active Selection Indicator */}
            {(selectedFile || usingSample) && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {usingSample ? 'Mobile_Phone_Test_Report_2026.pdf' : selectedFile?.name}
                    </p>
                    <p className="text-xs text-emerald-300">
                      {usingSample
                        ? 'Sample NABL Mobile Phone Test Report loaded'
                        : `${Math.max(1, Math.round((selectedFile?.size || 0) / 1024))} KB ready for audit`}
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              </div>
            )}

            {/* Sample Mobile Phone Test Report Loader */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0B0B] px-4 py-3">
              <div>
                <p className="text-xs font-medium text-white">Sample Test Report Available</p>
                <p className="font-mono text-[11px] text-[#A1A1AA]">
                  Mobile_Phone_Test_Report_2026.pdf
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSample}
                className="rounded-lg border border-white/20 px-3.5 py-2 text-xs font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap"
              >
                Use Sample Report
              </button>
            </div>

            {error && (
              <div role="alert" className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                {error}
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={handleRunAudit}
              disabled={loading || (!selectedFile && !usingSample)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>{loading ? 'Evaluating Clauses...' : 'Run Predictive Audit'}</span>
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Right Side: Key Testing Parameters */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-7">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Key Testing Parameters
            </h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA]">
              Clauses verified by the BIS Mitra Predictive Audit Engine for {productName}.
            </p>

            <ul className="mt-6 space-y-3">
              {paramsToDisplay.map((param, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-white/10 bg-[#0B0B0B] p-4 text-sm leading-relaxed text-white/90"
                >
                  <span className="block font-mono text-[11px] text-[#A1A1AA] mb-1">
                    PARAMETER {idx + 1}
                  </span>
                  {param}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4 text-xs text-[#A1A1AA]">
            Reports are evaluated against active MeitY / DPIIT Quality Control Orders and NABL ISO/IEC 17025 lab rules.
          </div>
        </div>
      </div>
    </div>
  );
}
