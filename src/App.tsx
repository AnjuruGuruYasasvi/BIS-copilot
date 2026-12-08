/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { apiFetchAudits } from './api';
import { ApplicationGuideView } from './components/ApplicationGuideView';
import { AuditResultView } from './components/AuditResultView';
import { AuthViews } from './components/AuthViews';
import { ComplianceCheckView } from './components/ComplianceCheckView';
import { FindStandardsView } from './components/FindStandardsView';
import { FloatingCopilot } from './components/FloatingCopilot';
import { LandingView } from './components/LandingView';
import { StandardUpdatesView } from './components/StandardUpdatesView';
import { TopNav } from './components/TopNav';
import { WorkspaceView } from './components/WorkspaceView';
import type {
  AppView,
  AuthUser,
  ComplianceAudit,
  CopilotMessage,
} from './types';

const WORKSPACE_VIEWS: ReadonlySet<AppView> = new Set([
  'workspace',
  'standards',
  'audit',
  'audit_result',
  'guide',
  'updates',
]);

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [selectedProduct, setSelectedProduct] = useState('Mobile Phone');
  const [selectedStandardCode, setSelectedStandardCode] = useState(
    'IS 13252 (Part 1) & IS 16333 (Part 3)'
  );
  const [selectedTestingParams, setSelectedTestingParams] = useState<string[]>([
    'Clause 4.5 & 5.2: Electrical Safety, Thermal & Isolation (IS 13252 Part 1)',
    'IS 16333 (Part 3): Indian Language Input & Display Support',
    'SAR Compliance: Specific Absorption Rate (≤ 1.6 W/kg)',
    'BIS Standard Mark (CRS R-Number) & NABL Lab Report',
  ]);

  const [audits, setAudits] = useState<ComplianceAudit[]>([]);
  const [currentAudit, setCurrentAudit] = useState<ComplianceAudit | null>(null);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);

  const copilotSessionId = useMemo(() => {
    return `bis-mitra-${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const navigate = useCallback(
    (nextView: AppView) => {
      if (WORKSPACE_VIEWS.has(nextView) && !user) {
        setView('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const handleAuthenticated = useCallback(async (token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    setUser(nextUser);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const data = await apiFetchAudits(token);
      setAudits(data.audits);
    } catch {
      setAudits([]);
    }
  }, []);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setAudits([]);
    setCurrentAudit(null);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAuditCompleted = useCallback((audit: ComplianceAudit) => {
    setCurrentAudit(audit);
    setAudits((prev) => [audit, ...prev.filter((a) => a.id !== audit.id)]);
    setView('audit_result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isWorkspace = WORKSPACE_VIEWS.has(view) && user !== null;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <TopNav
        view={view}
        user={user}
        auditCount={audits.length}
        onNavigate={navigate}
        onLogout={handleLogout}
      />

      <main>
        {view === 'landing' && (
          <LandingView
            user={user}
            authToken={authToken}
            copilotSessionId={copilotSessionId}
            copilotMessages={copilotMessages}
            onCopilotUpdate={setCopilotMessages}
            onNavigate={navigate}
          />
        )}

        {(view === 'signup' ||
          view === 'login' ||
          view === 'forgot' ||
          view === 'reset' ||
          view === 'reset_success') && (
          <AuthViews
            view={view}
            onNavigate={navigate}
            onAuthenticated={handleAuthenticated}
          />
        )}

        {isWorkspace && view === 'workspace' && user && (
          <WorkspaceView
            user={user}
            audits={audits}
            onNavigate={navigate}
            onSelectAudit={(audit) => {
              setCurrentAudit(audit);
              navigate('audit_result');
            }}
          />
        )}

        {isWorkspace && view === 'standards' && (
          <FindStandardsView
            onBack={() => navigate('workspace')}
            onSelectForAudit={(product, code, params) => {
              setSelectedProduct(product);
              setSelectedStandardCode(code);
              setSelectedTestingParams(params);
            }}
            onNavigate={navigate}
          />
        )}

        {isWorkspace && view === 'audit' && (
          <ComplianceCheckView
            authToken={authToken}
            productName={selectedProduct}
            standardCode={selectedStandardCode}
            testingParams={selectedTestingParams}
            onBack={() => navigate('workspace')}
            onAuditCompleted={handleAuditCompleted}
          />
        )}

        {isWorkspace && view === 'audit_result' && currentAudit && (
          <AuditResultView
            audit={currentAudit}
            onBack={() => navigate('workspace')}
            onNavigate={navigate}
          />
        )}

        {isWorkspace && view === 'audit_result' && !currentAudit && (
          <ComplianceCheckView
            authToken={authToken}
            productName={selectedProduct}
            standardCode={selectedStandardCode}
            testingParams={selectedTestingParams}
            onBack={() => navigate('workspace')}
            onAuditCompleted={handleAuditCompleted}
          />
        )}

        {isWorkspace && view === 'guide' && (
          <ApplicationGuideView
            productName={currentAudit?.productName || selectedProduct}
            standardCode={currentAudit?.standardCode || selectedStandardCode}
            checklist={currentAudit?.checklist || []}
            onBack={() => navigate('workspace')}
            onNavigate={navigate}
          />
        )}

        {isWorkspace && view === 'updates' && (
          <StandardUpdatesView
            onBack={() => navigate('workspace')}
            onNavigate={navigate}
          />
        )}
      </main>

      {isWorkspace && (
        <FloatingCopilot
          authToken={authToken}
          sessionId={copilotSessionId}
          messages={copilotMessages}
          onMessagesUpdate={setCopilotMessages}
        />
      )}
    </div>
  );
}
