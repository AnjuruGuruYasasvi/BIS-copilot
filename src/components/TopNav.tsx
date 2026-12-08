import { ChevronDown, Globe, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import type { AppView, AuthUser } from '../types';

interface TopNavProps {
  view: AppView;
  user: AuthUser | null;
  auditCount: number;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
}

export function TopNav({ view, user, auditCount, onNavigate, onLogout }: TopNavProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [lang, setLang] = useState<'EN' | 'HI'>('EN');

  const isAuthView =
    view === 'signup' ||
    view === 'login' ||
    view === 'forgot' ||
    view === 'reset' ||
    view === 'reset_success';

  const isWorkspaceView =
    view === 'workspace' ||
    view === 'standards' ||
    view === 'audit' ||
    view === 'audit_result' ||
    view === 'guide' ||
    view === 'updates';

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'standards', label: 'Find Standards' },
    { id: 'audit', label: 'Check Compliance' },
    { id: 'guide', label: 'Application Guide' },
    { id: 'updates', label: 'Standard Updates' },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/15 bg-[#0B0B0B]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4 lg:px-12">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-white"
        >
          BIS MITRA
        </button>

        {/* Zone 2: Contextual Navigation Links (Workspace views only) */}
        {isWorkspaceView && (
          <nav
            aria-label="Workspace navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#A1A1AA]"
          >
            {navItems.map((item) => {
              const isActive =
                view === item.id || (item.id === 'audit' && view === 'audit_result');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                    isActive
                      ? 'text-white border-b border-white'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Right Controls */}
        {isAuthView ? (
          <div className="relative flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-mono font-medium text-white hover:border-white/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang}</span>
            </button>

            {langOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-white/15 bg-[#121212] p-2 shadow-xl z-50">
                <button
                  type="button"
                  onClick={() => {
                    setLang('EN');
                    setLangOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <span>English (EN)</span>
                  {lang === 'EN' && <span className="font-mono text-[11px] text-[#A1A1AA]">Active</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLang('HI');
                    setLangOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <span>हिन्दी / Indic Script (IS 16333)</span>
                  {lang === 'HI' && <span className="font-mono text-[11px] text-[#A1A1AA]">Active</span>}
                </button>
              </div>
            )}
          </div>
        ) : user ? (
          <div className="relative flex items-center gap-3 shrink-0">
            {view === 'landing' && (
              <button
                type="button"
                onClick={() => onNavigate('workspace')}
                className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Workspace
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-[#141414] px-3.5 py-2 text-xs font-medium text-white hover:border-white/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
              <span className="max-w-[160px] truncate">{user.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-white/15 bg-[#121212] p-3 shadow-2xl z-50">
                <div className="border-b border-white/10 pb-2.5 mb-2">
                  <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                  <p className="text-xs text-[#A1A1AA] truncate">
                    {user.isGuest ? 'Guest Compliance Session' : user.email}
                  </p>
                </div>
                <div className="flex items-center justify-between px-1 py-1.5 text-xs text-[#A1A1AA]">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                    Saved Audits
                  </span>
                  <span className="font-mono tabular-nums text-white">{auditCount}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('workspace');
                  }}
                  className="mt-1 flex w-full items-center rounded-lg px-2 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Workspace Overview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-3 py-2 text-sm font-medium text-white hover:text-[#A1A1AA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#0B0B0B] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
