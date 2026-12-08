# BIS MITRA

AI-powered predictive compliance assistant for the Bureau of Indian Standards (BIS), covering CRS and ISI standard discovery, test report gap analysis, Manakonline filing roadmaps, QCO tracking, and RAG-powered regulatory intelligence.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide React
- **Backend:** Node.js, Express 4, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `adm-zip`
- **AI / RAG:** `@google/genai` (`gemini-4-hydrogen`) grounded against BIS standards & QCO tables in SQLite

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` for live BIS Copilot queries and custom uploaded test report analysis.
3. Start the full-stack server (port 3000):
   ```bash
   npm run dev
   ```
4. Run automated backend & UI verification tests:
   ```bash
   npm test
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```
