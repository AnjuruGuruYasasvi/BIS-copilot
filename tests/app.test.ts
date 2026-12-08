import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.ts';
import { createDatabase } from '../server/db.ts';
import type { AiService } from '../server/gemini.ts';

function createMockAiService(): AiService {
  return {
    async answerCopilotQuery(_db, question) {
      return {
        answer: `BIS CRS compliance for "${question}": Mobile phones require mandatory registration under MeitY QCO with IS 13252 (Part 1): 2010 and IS 16333 (Part 3): 2022, SAR <= 1.6 W/kg, BIS-recognized lab testing, and Standard Mark R-Number display.`,
        citations: [
          { code: 'IS 13252 (Part 1) · CRS', label: 'Safety Requirements' },
          { code: 'IS 16333 (Part 3)', label: 'Indian Language Support' },
        ],
      };
    },
    async analyzeUploadedReport({ fileName }) {
      return {
        readinessScore: 84,
        statusLabel: 'Readiness Score — Minor Gaps Found',
        summary: `Automated clause check finished for ${fileName}.`,
        findings: [
          {
            clauseRef: 'IS 13252 (Part 1) Clause 4.5',
            title: 'Electrical & Thermal Safety Verified',
            status: 'PASS',
            detail: 'Thermal profile passed within limits.',
            remediation: 'None required.',
          },
          {
            clauseRef: 'IS 16333 (Part 3)',
            title: 'Regional Language Font Table Incomplete',
            status: 'GAP',
            detail: 'Missing regional font confirmation.',
            remediation: 'Attach lab font rendering annex.',
          },
        ],
        checklist: [
          { step: 'Resolve Clause Gaps', status: 'In Progress', detail: 'Attach font annex.' },
          { step: 'BIS Recognized Lab Testing', status: 'Completed', detail: 'Lab test completed.' },
          { step: 'Manakonline Form-I Filing', status: 'Ready', detail: 'Ready to submit.' },
          { step: 'Grant of Registration (R-Number)', status: 'Est. 15 Days', detail: 'Pending BIS review.' },
        ],
      };
    },
  };
}

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApp(db, createMockAiService());
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        db.close();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

test('Auth signup, login, guest session, and password reset flow work end-to-end', async () => {
  const srv = await startTestServer();
  try {
    // 1. Sign up
    const signupRes = await fetch(`${srv.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A.Guru Yasasvi',
        email: 'ssv.anjuru@gmail.com',
        password: 'ssv@123',
      }),
    });
    assert.equal(signupRes.status, 201);
    const signupData = (await signupRes.json()) as { token: string; user: { name: string; email: string } };
    assert.equal(signupData.user.name, 'A.Guru Yasasvi');
    assert.ok(signupData.token);

    // 2. Login with created credentials
    const loginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ssv.anjuru@gmail.com',
        password: 'ssv@123',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = (await loginRes.json()) as { token: string };
    assert.ok(loginData.token);

    // 3. Forgot & Reset Password
    const forgotRes = await fetch(`${srv.baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ssv.anjuru@gmail.com' }),
    });
    assert.equal(forgotRes.status, 200);
    const forgotData = (await forgotRes.json()) as { resetToken: string };
    assert.ok(forgotData.resetToken);

    const resetRes = await fetch(`${srv.baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resetToken: forgotData.resetToken, newPassword: 'new@password123' }),
    });
    assert.equal(resetRes.status, 200);

    // 4. Login with updated password
    const reloginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ssv.anjuru@gmail.com',
        password: 'new@password123',
      }),
    });
    assert.equal(reloginRes.status, 200);

    // 5. Guest login
    const guestRes = await fetch(`${srv.baseUrl}/api/auth/guest`, { method: 'POST' });
    assert.equal(guestRes.status, 200);
    const guestData = (await guestRes.json()) as { user: { name: string; isGuest: boolean } };
    assert.equal(guestData.user.name, 'Guest User');
    assert.equal(guestData.user.isGuest, true);
  } finally {
    await srv.close();
  }
});

test('Standards search returns Mobile Phone CRS standards IS 13252 and IS 16333', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/standards/search?q=Mobile%20Phone`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as { standards: Array<{ code: string; scheme: string }> };
    assert.ok(data.standards.length >= 2);
    assert.ok(data.standards.some((s) => s.code.includes('IS 13252 (Part 1)')));
    assert.ok(data.standards.some((s) => s.code.includes('IS 16333 (Part 3)')));
  } finally {
    await srv.close();
  }
});

test('Predictive compliance audit evaluates sample Mobile Phone report to 78/100 and persists uploaded file audits', async () => {
  const srv = await startTestServer();
  try {
    const guestRes = await fetch(`${srv.baseUrl}/api/auth/guest`, { method: 'POST' });
    const guestData = (await guestRes.json()) as { token: string };

    // Sample Mobile Phone Audit
    const sampleForm = new FormData();
    sampleForm.append('productName', 'Mobile Phone');
    sampleForm.append('standardCode', 'IS 13252 (Part 1) & IS 16333 (Part 3)');
    sampleForm.append('useSample', 'true');

    const sampleAuditRes = await fetch(`${srv.baseUrl}/api/compliance/audit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${guestData.token}` },
      body: sampleForm,
    });
    assert.equal(sampleAuditRes.status, 200);
    const sampleAuditData = (await sampleAuditRes.json()) as {
      audit: { readinessScore: number; statusLabel: string; findings: Array<{ status: string }> };
    };
    assert.equal(sampleAuditData.audit.readinessScore, 78);
    assert.equal(sampleAuditData.audit.statusLabel, 'Readiness Score — Minor Gaps Found');
    assert.equal(sampleAuditData.audit.findings.length, 4);

    // Custom file upload audit
    const uploadForm = new FormData();
    uploadForm.append('productName', 'Mobile Phone');
    uploadForm.append('standardCode', 'IS 13252 (Part 1) & IS 16333 (Part 3)');
    uploadForm.append('useSample', 'false');
    uploadForm.append(
      'report',
      new Blob(['Test Report SAR 1.1 W/kg IS 13252 Part 1'], { type: 'text/plain' }),
      'custom_report.txt'
    );

    const uploadAuditRes = await fetch(`${srv.baseUrl}/api/compliance/audit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${guestData.token}` },
      body: uploadForm,
    });
    assert.equal(uploadAuditRes.status, 200);
    const uploadData = (await uploadAuditRes.json()) as { audit: { readinessScore: number } };
    assert.equal(uploadData.audit.readinessScore, 84);

    // Audit history persisted
    const historyRes = await fetch(`${srv.baseUrl}/api/compliance/audits`, {
      headers: { Authorization: `Bearer ${guestData.token}` },
    });
    assert.equal(historyRes.status, 200);
    const historyData = (await historyRes.json()) as { audits: unknown[] };
    assert.equal(historyData.audits.length, 2);
  } finally {
    await srv.close();
  }
});

test('BIS Copilot RAG endpoint and QCO updates endpoint return grounded responses', async () => {
  const srv = await startTestServer();
  try {
    const chatRes = await fetch(`${srv.baseUrl}/api/copilot/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'what is the BIS compliance of a mobile phone?',
        sessionId: 'test-session-1',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatData = (await chatRes.json()) as {
      reply: { content: string; citations: Array<{ code: string }> };
    };
    assert.ok(chatData.reply.content.includes('IS 13252 (Part 1)'));
    assert.ok(chatData.reply.citations.length >= 2);

    const qcoRes = await fetch(`${srv.baseUrl}/api/updates/qco`);
    assert.equal(qcoRes.status, 200);
    const qcoData = (await qcoRes.json()) as { updates: Array<{ summary: string }> };
    assert.ok(qcoData.updates.length >= 4);
    assert.ok(qcoData.updates[0].summary.includes('IS 13252 (Part 1) & IS 16333 (Part 3)'));
  } finally {
    await srv.close();
  }
});

test('Frontend component invariants: zero dead href=# links, zero slide numbers, empty auth inputs, and hero-only ticker', () => {
  const srcDir = path.resolve(process.cwd(), 'src');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) files.push(full);
    }
  };
  walk(srcDir);

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(content.includes('href="#"'), false, `Found placeholder href="#" in ${file}`);
    assert.equal(/Slide\s*0\d/i.test(content), false, `Found slide number in ${file}`);
  }

  const landingSrc = fs.readFileSync(path.join(srcDir, 'components/LandingView.tsx'), 'utf8');
  assert.ok(landingSrc.includes('SMART COMPLIANCE { } BETTER QUALITY { } FASTER CERTIFICATION'));

  const appSrc = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
  assert.equal(appSrc.includes('SMART COMPLIANCE'), false);

  const authSrc = fs.readFileSync(path.join(srcDir, 'components/AuthViews.tsx'), 'utf8');
  assert.equal(authSrc.includes('ssv.anjuru@gmail.com'), false);
  assert.equal(authSrc.includes('A.Guru Yasasvi'), false);
  assert.equal(authSrc.includes('ssv@123'), false);
});
