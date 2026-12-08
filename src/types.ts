export type AppView =
  | 'landing'
  | 'signup'
  | 'login'
  | 'forgot'
  | 'reset'
  | 'reset_success'
  | 'workspace'
  | 'standards'
  | 'audit'
  | 'audit_result'
  | 'guide'
  | 'updates';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  isGuest: boolean;
}

export interface StandardClause {
  clause: string;
  title: string;
  requirement: string;
}

export interface StandardItem {
  id: number;
  code: string;
  title: string;
  equivalentIec: string;
  category: string;
  scheme: string;
  qcoStatus: string;
  qcoNumber: string;
  effectiveDate: string;
  summary: string;
  clauses: StandardClause[];
  testingParams: string[];
  labRequirements: string;
  markingRules: string;
}

export interface AuditFinding {
  clauseRef: string;
  title: string;
  status: 'PASS' | 'GAP';
  detail: string;
  remediation: string;
}

export interface AuditChecklistStep {
  step: string;
  status: string;
  detail: string;
}

export interface ComplianceAudit {
  id: number;
  productName: string;
  standardCode: string;
  fileName: string;
  readinessScore: number;
  statusLabel: string;
  summary: string;
  findings: AuditFinding[];
  checklist: AuditChecklistStep[];
  createdAt: string;
}

export interface QcoUpdateItem {
  id: number;
  standardCode: string;
  title: string;
  ministry: string;
  effectiveDate: string;
  severity: string;
  summary: string;
  impactProducts: string;
  gazetteRef: string;
}

export interface CopilotCitation {
  code: string;
  label: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: CopilotCitation[];
}
