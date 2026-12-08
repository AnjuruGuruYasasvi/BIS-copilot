import type {
  AuthUser,
  ComplianceAudit,
  CopilotCitation,
  QcoUpdateItem,
  StandardItem,
} from './types';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

function authHeaders(token: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiSignup(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function apiGuestLogin(): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/guest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  return parseJsonResponse(res);
}

export async function apiForgotPassword(email: string): Promise<{
  ok: boolean;
  message: string;
  resetToken: string;
}> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseJsonResponse(res);
}

export async function apiResetPassword(payload: {
  resetToken: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function apiSearchStandards(query: string): Promise<{
  query: string;
  standards: StandardItem[];
}> {
  const res = await fetch(`/api/standards/search?q=${encodeURIComponent(query)}`);
  return parseJsonResponse(res);
}

export async function apiRunComplianceAudit(params: {
  token: string | null;
  productName: string;
  standardCode: string;
  useSample: boolean;
  file?: File | null;
}): Promise<{ audit: ComplianceAudit }> {
  const formData = new FormData();
  formData.append('productName', params.productName);
  formData.append('standardCode', params.standardCode);
  formData.append('useSample', params.useSample ? 'true' : 'false');
  if (params.file) {
    formData.append('report', params.file);
  }

  const res = await fetch('/api/compliance/audit', {
    method: 'POST',
    headers: authHeaders(params.token),
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function apiFetchAudits(token: string): Promise<{ audits: ComplianceAudit[] }> {
  const res = await fetch('/api/compliance/audits', {
    headers: authHeaders(token),
  });
  return parseJsonResponse(res);
}

export async function apiCopilotChat(params: {
  token: string | null;
  message: string;
  sessionId: string;
}): Promise<{
  reply: {
    role: 'assistant';
    content: string;
    citations: CopilotCitation[];
  };
}> {
  const res = await fetch('/api/copilot/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(params.token),
    },
    body: JSON.stringify({
      message: params.message,
      sessionId: params.sessionId,
    }),
  });
  return parseJsonResponse(res);
}

export async function apiFetchQcoUpdates(severity = ''): Promise<{ updates: QcoUpdateItem[] }> {
  const qs = severity ? `?severity=${encodeURIComponent(severity)}` : '';
  const res = await fetch(`/api/updates/qco${qs}`);
  return parseJsonResponse(res);
}
