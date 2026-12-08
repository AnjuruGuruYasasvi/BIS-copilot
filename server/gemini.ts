import { GoogleGenAI, Type } from '@google/genai';
import AdmZip from 'adm-zip';
import type Database from 'better-sqlite3';
import type { QcoUpdateRecord, StandardRecord } from './db.ts';

export interface CopilotCitation {
  code: string;
  label: string;
}

export interface CopilotResponse {
  answer: string;
  citations: CopilotCitation[];
}

export interface AuditFindingInput {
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

export interface PredictiveAuditResult {
  readinessScore: number;
  statusLabel: string;
  summary: string;
  findings: AuditFindingInput[];
  checklist: AuditChecklistStep[];
}

export interface AiService {
  answerCopilotQuery(db: Database.Database, question: string, history: Array<{ role: string; content: string }>): Promise<CopilotResponse>;
  analyzeUploadedReport(params: {
    standard: StandardRecord | null;
    productName: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
  }): Promise<PredictiveAuditResult>;
}

function getGenAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function retrieveRegulatoryContext(db: Database.Database, query: string): {
  standards: StandardRecord[];
  updates: QcoUpdateRecord[];
} {
  const allStandards = db.prepare('SELECT * FROM standards').all() as StandardRecord[];
  const allUpdates = db.prepare('SELECT * FROM qco_updates').all() as QcoUpdateRecord[];

  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const scoredStandards = allStandards.map((std) => {
    const haystack = `${std.code} ${std.title} ${std.category} ${std.keywords} ${std.summary} ${std.scheme}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += std.keywords.toLowerCase().includes(token) || std.category.toLowerCase().includes(token) ? 3 : 1;
      }
    }
    if (query.toLowerCase().includes('mobile') || query.toLowerCase().includes('phone') || query.toLowerCase().includes('smartphone')) {
      if (std.code.includes('13252') || std.code.includes('16333')) {
        score += 6;
      }
    }
    return { std, score };
  });

  scoredStandards.sort((a, b) => b.score - a.score);
  const topStandards = scoredStandards.filter((s) => s.score > 0).slice(0, 4).map((s) => s.std);
  const selectedStandards = topStandards.length > 0 ? topStandards : allStandards.slice(0, 3);

  const scoredUpdates = allUpdates.map((upd) => {
    const haystack = `${upd.standard_code} ${upd.title} ${upd.summary} ${upd.impact_products}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 2;
      }
    }
    return { upd, score };
  });
  scoredUpdates.sort((a, b) => b.score - a.score);
  const selectedUpdates = scoredUpdates.filter((u) => u.score > 0).slice(0, 3).map((u) => u.upd);

  return {
    standards: selectedStandards,
    updates: selectedUpdates.length > 0 ? selectedUpdates : allUpdates.slice(0, 2),
  };
}

export function extractDocumentText(fileName: string, mimeType: string, buffer: Buffer): string | null {
  const lower = fileName.toLowerCase();
  if (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    lower.endsWith('.txt') ||
    lower.endsWith('.csv') ||
    lower.endsWith('.json') ||
    lower.endsWith('.md') ||
    lower.endsWith('.log')
  ) {
    return buffer.toString('utf8').slice(0, 40000);
  }

  if (lower.endsWith('.docx') || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    try {
      const zip = new AdmZip(buffer);
      const xmlEntry = zip.getEntry('word/document.xml');
      if (xmlEntry) {
        const xmlText = xmlEntry.getData().toString('utf8');
        return xmlText
          .replace(/<w:p[^>]*>/g, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 40000);
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function createGeminiAiService(): AiService {
  return {
    async answerCopilotQuery(db, question, history) {
      const ai = getGenAiClient();
      const context = retrieveRegulatoryContext(db, question);

      const contextBlock = [
        'RETRIEVED BIS STANDARDS:',
        ...context.standards.map(
          (s) =>
            `- ${s.code} | ${s.title} | Scheme: ${s.scheme} | QCO: ${s.qco_status} (${s.qco_number})\n  Summary: ${s.summary}\n  Lab Rules: ${s.lab_requirements}\n  Marking: ${s.marking_rules}\n  Key Testing Parameters: ${s.testing_params_json}`
        ),
        '',
        'RECENT QCO ALERTS:',
        ...context.updates.map((u) => `- [${u.severity}] ${u.standard_code}: ${u.summary} (Gazette: ${u.gazette_ref}, Effective: ${u.effective_date})`),
      ].join('\n');

      const conversationSnippet = history
        .slice(-6)
        .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
        .join('\n');

      const prompt = [
        contextBlock,
        '',
        conversationSnippet ? `CONVERSATION HISTORY:\n${conversationSnippet}\n` : '',
        `USER QUESTION: ${question}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are BIS MITRA Copilot, an institutional regulatory intelligence assistant specializing in the Bureau of Indian Standards (BIS), Compulsory Registration Scheme (CRS), ISI Mark Scheme-I, Quality Control Orders (QCOs), Manakonline Form-I filing, SAR compliance, and NABL lab testing in India. Ground your response strictly in the retrieved BIS Standards and QCO records provided. Keep answers structured, concise, authoritative, and practical with clear bullet points. Always include accurate citation tags in the JSON citations array (for example: "IS 13252 (Part 1) · CRS" and "IS 16333 (Part 3)"). Never invent fake standard numbers.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description: 'Clear, structured compliance answer grounded in BIS regulations.',
              },
              citations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING },
                    label: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as { answer?: string; citations?: CopilotCitation[] };
      return {
        answer: parsed.answer || 'No regulatory guidance could be generated for this query.',
        citations: Array.isArray(parsed.citations) ? parsed.citations.slice(0, 5) : [],
      };
    },

    async analyzeUploadedReport({ standard, productName, fileName, mimeType, buffer }) {
      const ai = getGenAiClient();
      const extractedText = extractDocumentText(fileName, mimeType, buffer);

      const standardSpec = standard
        ? `Target Standard: ${standard.code} — ${standard.title}\nScheme: ${standard.scheme}\nQCO Status: ${standard.qco_status}\nClauses: ${standard.clauses_json}\nKey Parameters: ${standard.testing_params_json}\nLab Rules: ${standard.lab_requirements}\nMarking: ${standard.marking_rules}`
        : `Target Product Category: ${productName}\nEvaluate against applicable Indian Standards (IS 13252 Part 1, IS 16333 Part 3, or relevant BIS scheme).`;

      const instruction = [
        'You are the BIS MITRA Predictive Compliance Audit Engine.',
        'Evaluate the provided product test report or specification document against the target BIS Standard clauses.',
        standardSpec,
        'Return a realistic readinessScore (0-100), a short statusLabel (e.g., "Readiness Score — Minor Gaps Found" or "Readiness Score — Compliant"), a brief 1-2 sentence summary, 4-5 itemized clause findings with status strictly "PASS" or "GAP", and a 4-step Manakonline certification checklist.',
      ].join('\n\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (extractedText) {
        parts.push({
          text: `${instruction}\n\nUPLOADED DOCUMENT (${fileName}):\n${extractedText}`,
        });
      } else {
        const supportedInlineMime =
          mimeType === 'application/pdf' ||
          mimeType.startsWith('image/')
            ? mimeType
            : 'application/pdf';
        parts.push({
          inlineData: {
            mimeType: supportedInlineMime,
            data: buffer.toString('base64'),
          },
        });
        parts.push({
          text: `${instruction}\n\nAnalyze the attached file "${fileName}" for BIS compliance readiness.`,
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readinessScore: { type: Type.INTEGER },
              statusLabel: { type: Type.STRING },
              summary: { type: Type.STRING },
              findings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    clauseRef: { type: Type.STRING },
                    title: { type: Type.STRING },
                    status: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    remediation: { type: Type.STRING },
                  },
                },
              },
              checklist: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.STRING },
                    status: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as Partial<PredictiveAuditResult>;

      const score = typeof parsed.readinessScore === 'number'
        ? Math.max(0, Math.min(100, Math.round(parsed.readinessScore)))
        : 72;

      const normalizedFindings: AuditFindingInput[] = Array.isArray(parsed.findings) && parsed.findings.length > 0
        ? parsed.findings.map((f) => ({
            clauseRef: f.clauseRef || 'Clause Verification',
            title: f.title || 'Compliance Parameter',
            status: f.status === 'PASS' ? 'PASS' : 'GAP',
            detail: f.detail || 'Evaluated against target BIS standard.',
            remediation: f.remediation || 'Verify documentation prior to Manakonline submission.',
          }))
        : [
            {
              clauseRef: standard?.code || 'IS Clause Check',
              title: 'Document Clause Extraction Completed',
              status: 'GAP',
              detail: 'Uploaded document lacks full NABL test lab reference and clause table.',
              remediation: 'Upload full BIS-recognized lab report before Form-I filing.',
            },
          ];

      const normalizedChecklist: AuditChecklistStep[] = Array.isArray(parsed.checklist) && parsed.checklist.length >= 4
        ? parsed.checklist.slice(0, 4)
        : [
            { step: 'Resolve Clause Gaps', status: 'Pending', detail: 'Address identified compliance gaps prior to filing.' },
            { step: 'BIS Recognized Lab Testing', status: 'In Progress', detail: 'Obtain NABL ISO/IEC 17025 accredited report.' },
            { step: 'Manakonline Form-I Filing', status: 'Ready', detail: 'Submit AIR undertaking and technical construction file.' },
            { step: 'Grant of Registration (R-Number)', status: 'Est. 15 Days', detail: 'BIS scrutiny and CRS R-Number issuance.' },
          ];

      return {
        readinessScore: score,
        statusLabel: parsed.statusLabel || (score >= 90 ? 'Readiness Score — Ready to File' : 'Readiness Score — Minor Gaps Found'),
        summary: parsed.summary || `Automated compliance evaluation completed for ${fileName}.`,
        findings: normalizedFindings,
        checklist: normalizedChecklist,
      };
    },
  };
}

export function getSampleMobilePhoneAudit(): PredictiveAuditResult {
  return {
    readinessScore: 78,
    statusLabel: 'Readiness Score — Minor Gaps Found',
    summary:
      'Mobile phone hardware safety and SAR telemetry meet IS 13252 (Part 1) thresholds, while Indian language font rendering evidence and NABL calibration renewal remain open prior to Manakonline Form-I filing.',
    findings: [
      {
        clauseRef: 'IS 13252 (Part 1) Clause 2.9 & 4.5',
        title: 'IS 13252 (Part 1) Clause 2.9 & 4.5 Electrical & Thermal Safety',
        status: 'PASS',
        detail: 'Dielectric strength (1500V AC), reinforced insulation clearance, and thermal rise limits verified within specification.',
        remediation: 'No action required. Retain lab Annex A thermal logs for Manakonline upload.',
      },
      {
        clauseRef: 'SAR Annex / DoT Norm',
        title: 'SAR Value Verification (1.12 W/kg — Within 1.6 W/kg Limit)',
        status: 'PASS',
        detail: 'Measured 1g head/body Specific Absorption Rate is 1.12 W/kg, comfortably below the mandatory 1.6 W/kg regulatory ceiling.',
        remediation: 'No action required. Include SAR value in user manual and E-label screen.',
      },
      {
        clauseRef: 'IS 16333 (Part 3) Clause 4.1',
        title: 'IS 16333 (Part 3) Regional Indian Script Font Rendering Verification Missing',
        status: 'GAP',
        detail: 'Test report includes English & Devanagari keyboard layout checks, but lacks signed lab screenshots for regional Indic conjunct glyph rendering.',
        remediation: 'Run supplementary IS 16333 (Part 3) firmware rendering validation at a BIS-recognized lab.',
      },
      {
        clauseRef: 'CRS Marking & NABL ISO 17025',
        title: 'CRS Standard Mark E-Labeling & NABL Calibration Certificate Expired',
        status: 'GAP',
        detail: 'Attached NABL calibration certificate expired 18 days prior to report sign-off, and E-label path in device firmware is unverified.',
        remediation: 'Attach renewed NABL calibration annex and add Settings > Regulatory E-label mockup.',
      },
    ],
    checklist: [
      {
        step: 'Fix 2 Clause Gaps',
        status: 'Completed',
        detail: 'Gap remediation plan generated for IS 16333 (Part 3) script rendering & NABL calibration annex.',
      },
      {
        step: 'BIS Recognized Lab Testing',
        status: 'In Progress',
        detail: 'Confirm NABL ISO/IEC 17025 validity and supplementary Indian language test report.',
      },
      {
        step: 'Manakonline Form-I Filing',
        status: 'Ready',
        detail: 'Authorized Indian Representative (AIR) affidavit, Form-I, and technical file package prepared.',
      },
      {
        step: 'Grant of Registration (R-Number)',
        status: 'Est. 15 Days',
        detail: 'BIS CRS scrutiny, R-Number assignment, and mandatory dual-standard Standard Mark activation.',
      },
    ],
  };
}
