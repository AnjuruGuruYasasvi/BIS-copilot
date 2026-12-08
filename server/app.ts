import express from 'express';
import multer from 'multer';
import type Database from 'better-sqlite3';
import {
  generateResetToken,
  hashPassword,
  hashResetToken,
  optionalAuth,
  requireAuth,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import type { QcoUpdateRecord, StandardRecord } from './db.ts';
import {
  createGeminiAiService,
  getSampleMobilePhoneAudit,
  type AiService,
} from './gemini.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB cap
  },
});

export function createApp(db: Database.Database, customAiService?: AiService): express.Express {
  const app = express();
  const aiService = customAiService ?? createGeminiAiService();

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'BIS MITRA API' });
  });

  // ============================================================================
  // AUTHENTICATION & PASSWORD RESET ROUTES
  // ============================================================================

  app.post('/api/auth/signup', async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists. Please log in instead.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const result = db
        .prepare('INSERT INTO users (name, email, password_hash, role, is_guest) VALUES (?, ?, ?, ?, 0)')
        .run(name, email, passwordHash, 'user');

      const userId = Number(result.lastInsertRowid);
      const userPayload = {
        userId,
        name,
        email,
        role: 'user',
        isGuest: false,
      };
      const token = signAuthToken(userPayload);

      res.status(201).json({
        token,
        user: {
          id: userId,
          name,
          email,
          role: 'user',
          isGuest: false,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Sign up failed.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = db
        .prepare('SELECT id, name, email, password_hash, role, is_guest FROM users WHERE email = ?')
        .get(email) as
        | { id: number; name: string; email: string; password_hash: string; role: string; is_guest: number }
        | undefined;

      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const isMatch = await verifyPassword(password, user.password_hash);
      if (!isMatch) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signAuthToken({
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isGuest: user.is_guest === 1,
      });

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isGuest: user.is_guest === 1,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed.' });
    }
  });

  app.post('/api/auth/guest', (_req, res) => {
    try {
      const guestEmail = `guest-${Date.now()}-${Math.floor(Math.random() * 10000)}@guest.bismitra.local`;
      const result = db
        .prepare('INSERT INTO users (name, email, password_hash, role, is_guest) VALUES (?, ?, ?, ?, 1)')
        .run('Guest User', guestEmail, 'GUEST_SESSION', 'guest');

      const userId = Number(result.lastInsertRowid);
      const token = signAuthToken({
        userId,
        name: 'Guest User',
        email: guestEmail,
        role: 'guest',
        isGuest: true,
      });

      res.json({
        token,
        user: {
          id: userId,
          name: 'Guest User',
          email: guestEmail,
          role: 'guest',
          isGuest: true,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to start guest session.' });
    }
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid account email address.' });
        return;
      }

      const user = db.prepare('SELECT id, email FROM users WHERE email = ? AND is_guest = 0').get(email) as
        | { id: number; email: string }
        | undefined;

      if (!user) {
        res.status(404).json({ error: 'No registered account found for that email address.' });
        return;
      }

      const rawToken = generateResetToken();
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      db.prepare('INSERT INTO password_resets (user_id, email, token_hash, expires_at) VALUES (?, ?, ?, ?)').run(
        user.id,
        user.email,
        tokenHash,
        expiresAt
      );

      res.json({
        ok: true,
        message: 'Password reset link verified for this account. Set your new password below.',
        resetToken: rawToken,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Password reset request failed.' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const resetToken = typeof req.body?.resetToken === 'string' ? req.body.resetToken.trim() : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!resetToken) {
        res.status(400).json({ error: 'Reset token is missing or expired.' });
        return;
      }
      if (!newPassword || newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters long.' });
        return;
      }

      const tokenHash = hashResetToken(resetToken);
      const resetRecord = db
        .prepare('SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ? ORDER BY id DESC LIMIT 1')
        .get(tokenHash) as
        | { id: number; user_id: number; expires_at: string; used_at: string | null }
        | undefined;

      if (!resetRecord || resetRecord.used_at) {
        res.status(400).json({ error: 'Invalid or already used password reset token.' });
        return;
      }

      if (new Date(resetRecord.expires_at).getTime() < Date.now()) {
        res.status(400).json({ error: 'Password reset token has expired. Please request a new reset link.' });
        return;
      }

      const passwordHash = await hashPassword(newPassword);
      const updateTx = db.transaction(() => {
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, resetRecord.user_id);
        db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE id = ?").run(resetRecord.id);
      });
      updateTx();

      res.json({
        ok: true,
        message: 'Password Updated Successfully',
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Password update failed.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // ============================================================================
  // STANDARDS SEARCH & DETAILS ROUTES
  // ============================================================================

  app.get('/api/standards/search', (req, res) => {
    try {
      const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
      const all = db.prepare('SELECT * FROM standards ORDER BY id ASC').all() as StandardRecord[];

      let matched = all;
      if (q.length > 0) {
        const tokens = q
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter(Boolean);

        matched = all
          .map((std) => {
            const haystack = `${std.code} ${std.title} ${std.category} ${std.keywords} ${std.scheme} ${std.summary}`.toLowerCase();
            let score = 0;
            for (const token of tokens) {
              if (haystack.includes(token)) {
                score += std.category.toLowerCase().includes(token) || std.keywords.toLowerCase().includes(token) ? 3 : 1;
              }
            }
            return { std, score };
          })
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((item) => item.std);
      }

      const formatted = matched.map((s) => ({
        id: s.id,
        code: s.code,
        title: s.title,
        equivalentIec: s.equivalent_iec,
        category: s.category,
        scheme: s.scheme,
        qcoStatus: s.qco_status,
        qcoNumber: s.qco_number,
        effectiveDate: s.effective_date,
        summary: s.summary,
        clauses: JSON.parse(s.clauses_json),
        testingParams: JSON.parse(s.testing_params_json),
        labRequirements: s.lab_requirements,
        markingRules: s.marking_rules,
      }));

      res.json({ query: q, standards: formatted });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Standards search failed.' });
    }
  });

  // ============================================================================
  // PREDICTIVE COMPLIANCE AUDIT ROUTES
  // ============================================================================

  app.post('/api/compliance/audit', optionalAuth, upload.single('report'), async (req: AuthenticatedRequest, res) => {
    try {
      const useSample = req.body?.useSample === 'true' || req.body?.useSample === true;
      const productName = typeof req.body?.productName === 'string' && req.body.productName.trim()
        ? req.body.productName.trim()
        : 'Mobile Phone';
      const standardCode = typeof req.body?.standardCode === 'string' && req.body.standardCode.trim()
        ? req.body.standardCode.trim()
        : 'IS 13252 (Part 1) & IS 16333 (Part 3)';

      const standardRow = (db
        .prepare('SELECT * FROM standards WHERE code = ? OR category LIKE ? LIMIT 1')
        .get(standardCode, `%${productName}%`) as StandardRecord | undefined) ?? null;

      let fileName = 'Mobile_Phone_Test_Report_2026.pdf';
      let fileType = 'application/pdf';
      let result;

      if (useSample && !req.file) {
        result = getSampleMobilePhoneAudit();
      } else if (req.file) {
        fileName = req.file.originalname;
        fileType = req.file.mimetype || 'application/octet-stream';

        if (fileName.toLowerCase().includes('mobile_phone_test_report_2026')) {
          result = getSampleMobilePhoneAudit();
        } else {
          result = await aiService.analyzeUploadedReport({
            standard: standardRow,
            productName,
            fileName,
            mimeType: fileType,
            buffer: req.file.buffer,
          });
        }
      } else {
        res.status(400).json({ error: 'Please upload a test report file or load the sample report first.' });
        return;
      }

      const userId = req.user?.userId ?? null;
      const insertAuditTx = db.transaction(() => {
        const auditInsert = db
          .prepare(`
            INSERT INTO compliance_audits (
              user_id, standard_code, product_name, file_name, file_type,
              readiness_score, status_label, summary, checklist_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .run(
            userId,
            standardCode,
            productName,
            fileName,
            fileType,
            result.readinessScore,
            result.statusLabel,
            result.summary,
            JSON.stringify(result.checklist)
          );

        const auditId = Number(auditInsert.lastInsertRowid);
        const insertFinding = db.prepare(`
          INSERT INTO audit_findings (
            audit_id, clause_ref, title, status, detail, remediation, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        result.findings.forEach((finding, idx) => {
          insertFinding.run(
            auditId,
            finding.clauseRef,
            finding.title,
            finding.status,
            finding.detail,
            finding.remediation,
            idx
          );
        });

        return auditId;
      });

      const auditId = insertAuditTx();

      res.json({
        audit: {
          id: auditId,
          productName,
          standardCode,
          fileName,
          readinessScore: result.readinessScore,
          statusLabel: result.statusLabel,
          summary: result.summary,
          findings: result.findings,
          checklist: result.checklist,
          createdAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Compliance audit failed.' });
    }
  });

  app.get('/api/compliance/audits', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const audits = db
        .prepare(
          `SELECT id, standard_code, product_name, file_name, readiness_score, status_label, summary, checklist_json, created_at
           FROM compliance_audits WHERE user_id = ? ORDER BY id DESC LIMIT 20`
        )
        .all(req.user!.userId) as Array<{
          id: number;
          standard_code: string;
          product_name: string;
          file_name: string;
          readiness_score: number;
          status_label: string;
          summary: string;
          checklist_json: string;
          created_at: string;
        }>;

      const hydrated = audits.map((a) => {
        const findings = db
          .prepare('SELECT clause_ref, title, status, detail, remediation FROM audit_findings WHERE audit_id = ? ORDER BY sort_order ASC')
          .all(a.id) as Array<{ clause_ref: string; title: string; status: string; detail: string; remediation: string }>;

        return {
          id: a.id,
          standardCode: a.standard_code,
          productName: a.product_name,
          fileName: a.file_name,
          readinessScore: a.readiness_score,
          statusLabel: a.status_label,
          summary: a.summary,
          checklist: JSON.parse(a.checklist_json),
          findings: findings.map((f) => ({
            clauseRef: f.clause_ref,
            title: f.title,
            status: f.status,
            detail: f.detail,
            remediation: f.remediation,
          })),
          createdAt: a.created_at,
        };
      });

      res.json({ audits: hydrated });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch audit history.' });
    }
  });

  // ============================================================================
  // BIS COPILOT RAG CHAT ROUTE
  // ============================================================================

  app.post('/api/copilot/chat', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const sessionId = typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim()
        : 'default-session';

      if (!message) {
        res.status(400).json({ error: 'Please enter a compliance question.' });
        return;
      }

      const historyRows = db
        .prepare('SELECT role, content FROM copilot_messages WHERE session_id = ? ORDER BY id DESC LIMIT 10')
        .all(sessionId) as Array<{ role: string; content: string }>;
      const history = historyRows.reverse();

      const reply = await aiService.answerCopilotQuery(db, message, history);
      const userId = req.user?.userId ?? null;

      const saveTx = db.transaction(() => {
        db.prepare(
          'INSERT INTO copilot_messages (session_id, user_id, role, content, citations_json) VALUES (?, ?, ?, ?, ?)'
        ).run(sessionId, userId, 'user', message, '[]');

        db.prepare(
          'INSERT INTO copilot_messages (session_id, user_id, role, content, citations_json) VALUES (?, ?, ?, ?, ?)'
        ).run(sessionId, userId, 'assistant', reply.answer, JSON.stringify(reply.citations));
      });
      saveTx();

      res.json({
        reply: {
          role: 'assistant',
          content: reply.answer,
          citations: reply.citations,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'BIS Copilot failed to generate a response.';
      res.status(500).json({ error: msg });
    }
  });

  // ============================================================================
  // QCO & STANDARD UPDATES ROUTE
  // ============================================================================

  app.get('/api/updates/qco', (req, res) => {
    try {
      const severity = typeof req.query?.severity === 'string' ? req.query.severity.trim() : '';
      const updates = (
        severity
          ? db.prepare('SELECT * FROM qco_updates WHERE severity = ? ORDER BY id ASC').all(severity)
          : db.prepare('SELECT * FROM qco_updates ORDER BY id ASC').all()
      ) as QcoUpdateRecord[];

      res.json({
        updates: updates.map((u) => ({
          id: u.id,
          standardCode: u.standard_code,
          title: u.title,
          ministry: u.ministry,
          effectiveDate: u.effective_date,
          severity: u.severity,
          summary: u.summary,
          impactProducts: u.impact_products,
          gazetteRef: u.gazette_ref,
        })),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch QCO updates.' });
    }
  });

  return app;
}
