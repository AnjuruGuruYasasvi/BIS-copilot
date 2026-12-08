import { ArrowRight, Bell, CheckSquare, FileCheck2, Loader2, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiCopilotChat } from '../api';
import type { AppView, AuthUser, CopilotMessage } from '../types';
import { BisEmblem } from './BisEmblem';

interface LandingViewProps {
  user: AuthUser | null;
  authToken: string | null;
  copilotSessionId: string;
  copilotMessages: CopilotMessage[];
  onCopilotUpdate: (messages: CopilotMessage[]) => void;
  onNavigate: (view: AppView) => void;
}

const HERO_SUBTITLE = 'simpler.smarter.faster';

export function LandingView({
  user,
  authToken,
  copilotSessionId,
  copilotMessages,
  onCopilotUpdate,
  onNavigate,
}: LandingViewProps) {
  const [typedLength, setTypedLength] = useState(HERO_SUBTITLE.length);
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setTypedLength(HERO_SUBTITLE.length);
      return;
    }

    setTypedLength(0);
    let current = 0;
    const interval = window.setInterval(() => {
      current += 1;
      setTypedLength(current);
      if (current >= HERO_SUBTITLE.length) {
        window.clearInterval(interval);
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, []);

  const handlePrimaryStart = () => {
    if (user) {
      onNavigate('workspace');
    } else {
      onNavigate('signup');
    }
  };

  const handleFeatureLaunch = (targetView: AppView) => {
    if (user) {
      onNavigate(targetView);
    } else {
      onNavigate('login');
    }
  };

  const handleCopilotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const query = copilotInput.trim();
    if (!query || copilotLoading) return;

    setCopilotError(null);
    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
    };
    const nextHistory = [...copilotMessages, userMsg];
    onCopilotUpdate(nextHistory);
    setCopilotInput('');
    setCopilotLoading(true);

    try {
      const data = await apiCopilotChat({
        token: authToken,
        message: query,
        sessionId: copilotSessionId,
      });

      const assistantMsg: CopilotMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply.content,
        citations: data.reply.citations,
      };
      onCopilotUpdate([...nextHistory, assistantMsg]);
    } catch (err) {
      setCopilotError(err instanceof Error ? err.message : 'Unable to reach BIS Copilot right now.');
    } finally {
      setCopilotLoading(false);
    }
  };

  const tickerText = 'SMART COMPLIANCE { } BETTER QUALITY { } FASTER CERTIFICATION';

  return (
    <div className="bg-[#0B0B0B] text-white">
      {/* =====================================================================
          HERO SCREEN (Ticker appears STRICTLY on this Home / Hero screen only)
         ===================================================================== */}
      <section className="relative flex min-h-[calc(100vh-4.25rem)] flex-col justify-between border-b border-white/15">
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-12 px-6 py-12 lg:grid-cols-12 lg:px-12 lg:py-16">
          {/* Left Half */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <p className="font-mono text-xs tracking-wider text-[#A1A1AA] mb-5">
              BUREAU OF INDIAN STANDARDS · PREDICTIVE COMPLIANCE
            </p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-tight leading-[1.03] text-white text-balance">
              Your BIS Guide
            </h1>
            <p
              aria-label={HERO_SUBTITLE}
              className="mt-5 font-mono text-lg sm:text-xl text-[#A1A1AA] min-h-[1.75rem]"
            >
              <span>{HERO_SUBTITLE.slice(0, typedLength)}</span>
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-5 w-[2px] translate-y-0.5 bg-white/80 animate-pulse"
              />
            </p>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A1A1AA]">
              Identify applicable IS and IEC standards, audit product test reports against active Quality Control Orders, and prepare Manakonline filings without guesswork.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center rounded-full border border-white/20 px-6 py-3.5 text-sm font-medium text-white hover:border-white/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {user ? 'Open Workspace' : 'Sign in to Account'}
              </button>
            </div>
          </div>

          {/* Right Half: Sliding Official Monochrome BIS & ISI Architectural Emblem */}
          <div className="lg:col-span-6">
            <BisEmblem />
          </div>
        </div>

        {/* Bottom Horizontal Scrolling Ticker — Strictly Hero Screen Only */}
        <div
          aria-label="Compliance highlights"
          className="w-full overflow-hidden border-t border-white/15 bg-[#000000] py-3.5"
        >
          <div className="bis-marquee-track font-mono text-xs tracking-[0.22em] text-white/85">
            {Array.from({ length: 8 }).map((_, idx) => (
              <span key={idx} className="mx-8 whitespace-nowrap">
                {tickerText}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BIS COPILOT SPLIT SECTION (Live Question Flow)
         ===================================================================== */}
      <section className="border-b border-white/15 bg-[#0B0B0B]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-stretch gap-10 px-6 py-20 lg:grid-cols-12 lg:px-12 lg:py-24">
          {/* Left Half */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1] text-white text-balance">
              Ask. Get Answers. Move Forward.
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-[#A1A1AA]">
              Instant regulatory intelligence trained on BIS Standards, QCOs, and CRS guidelines.
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Half: Interactive BIS Copilot Chat Panel (Empty Input Box) */}
          <div className="lg:col-span-7">
            <div className="flex h-full min-h-[420px] flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">BIS Copilot</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Grounded in Indian Standards, CRS &amp; ISI schemes, and active QCOs
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#A1A1AA]">RAG · LIVE</span>
              </div>

              <div className="my-5 flex-1 space-y-4 overflow-y-auto max-h-[320px] pr-1">
                {copilotMessages.length === 0 ? (
                  <div className="flex h-full min-h-[200px] flex-col items-start justify-center rounded-xl border border-dashed border-white/15 bg-[#0B0B0B] p-6">
                    <p className="text-sm font-medium text-white">
                      Ask a BIS regulatory or product compliance question below.
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
                      For example, ask about mobile phone BIS registration under CRS, IS 13252 (Part 1), IS 16333 (Part 3), SAR limits, NABL lab testing, or R-number marking rules.
                    </p>
                  </div>
                ) : (
                  copilotMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-4 ${
                        msg.role === 'user'
                          ? 'ml-8 border border-white/20 bg-[#1A1A1A] text-white'
                          : 'mr-4 border border-white/10 bg-[#0B0B0B] text-white'
                      }`}
                    >
                      <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                        {msg.role === 'user' ? 'You' : 'BIS Copilot'}
                      </p>
                      <div className="whitespace-pre-line text-sm leading-relaxed text-white/95">
                        {msg.content}
                      </div>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
                          {msg.citations.map((cit, i) => (
                            <span
                              key={i}
                              className="rounded-md border border-white/15 bg-[#141414] px-2.5 py-1 font-mono text-[11px] text-white/90"
                            >
                              {cit.code}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {copilotLoading && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B0B0B] p-4 text-xs text-[#A1A1AA]">
                    <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
                    <span>Retrieving BIS Standards &amp; QCO guidelines...</span>
                  </div>
                )}

                {copilotError && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                    {copilotError}
                  </div>
                )}
              </div>

              <form onSubmit={handleCopilotSubmit} className="flex items-center gap-3 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={copilotInput}
                  onChange={(e) => setCopilotInput(e.target.value)}
                  placeholder="Ask about BIS standards, QCOs, SAR limits, or CRS registration..."
                  aria-label="Ask BIS Copilot a compliance question"
                  className="flex-1 rounded-xl border border-white/15 bg-[#0B0B0B] px-4 py-3 text-sm text-white placeholder-[#A1A1AA]/70 focus:border-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={copilotLoading || !copilotInput.trim()}
                  aria-label="Send question to BIS Copilot"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Ask</span>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          KEY FEATURES & CLOSING BANNER
         ===================================================================== */}
      <section className="bg-[#0B0B0B]">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12 lg:py-24">
          <div className="mb-10 flex flex-col gap-2">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Key Features
            </h2>
            <p className="text-base text-[#A1A1AA]">
              Purpose-built regulatory tooling for manufacturers, importers, and compliance teams.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <button
              type="button"
              onClick={() => handleFeatureLaunch('audit')}
              className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-7 text-left hover:border-white/40 transition-colors cursor-pointer"
            >
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0B0B0B]">
                  <FileCheck2 className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Predictive Gap Detection
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Identify certification gaps instantly using smart predictive analysis
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-white group-hover:translate-x-0.5 transition-transform">
                Run Compliance Audit <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFeatureLaunch('updates')}
              className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-7 text-left hover:border-white/40 transition-colors cursor-pointer"
            >
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0B0B0B]">
                  <Bell className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Live QCO &amp; Amendment Radar
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Stay ahead with real-time updates on Quality Control Orders &amp; standards
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-white group-hover:translate-x-0.5 transition-transform">
                View QCO Updates <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFeatureLaunch('guide')}
              className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-[#111111] p-7 text-left hover:border-white/40 transition-colors cursor-pointer"
            >
              <div>
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0B0B0B]">
                  <CheckSquare className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Automated Manak Filing Checklist
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Automate your document preparation and Indian standards workflow
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-white group-hover:translate-x-0.5 transition-transform">
                Open Application Guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Closing Banner */}
          <div className="mt-16 flex flex-col items-start justify-between gap-8 rounded-2xl border border-white/15 bg-[#111111] p-8 sm:flex-row sm:items-center lg:p-12">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance">
                Stay Compliant. Build with Confidence.
              </h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                Access BIS standard discovery, test report gap analysis, and Manakonline certification guides.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Launch BIS Mitra Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
