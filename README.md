# SaafHawa – Clean Air Companion

SaafHawa – Clean Air Companion is a GenAI assistant that helps families and communities navigate severe winter smog and urban air pollution. It suggests low-emission daily routines, indoor air-quality hacks and sustainable alternatives tailored to the user's location and lifestyle, and clearly explains the direct impact of each choice.

## Problem Statement Capability Mapping

- [x] **Location + Lifestyle Tailoring** → `src/components/ProfileForm.tsx` & `src/components/profile/*` (city entry, browser geolocation, children/elderly/asthma sensitivity toggles, commute mode, outdoor activity, home ventilation type, budget, and English/தமிழ்/हिन्दी language switching)
- [x] **Winter Smog & Live CPCB Risk Assessment** → `src/components/AqiRiskBanner.tsx` & `src/lib/aqiBands.ts` (live Search-grounded CPCB AQI, PM2.5, PM10, dominant pollutant, 24h outlook, icon+text risk band, manual AQI fallback, non-medical-advice notice)
- [x] **Low-Emission Daily Routines** → `src/components/PlanTabs.tsx` (`Daily Routine` tab with exposure drop, weekly CO₂ saved, health benefit, and why)
- [x] **Indoor Air-Quality Hacks** → `src/components/PlanTabs.tsx` (`Indoor Hacks` tab with budget-matched ventilation and filtration actions)
- [x] **Sustainable Alternatives** → `src/components/PlanTabs.tsx` (`Sustainable Swaps` tab with low-emission transport, cooking, and community swaps)
- [x] **Direct Impact Explanation & Totals** → `src/components/ImpactSummary.tsx` & `src/lib/impact.ts` (combined weekly exposure reduction %, total CO₂ avoided kg/week, and accessible SVG breakdown chart with text alternative)
- [x] **Families & Communities Follow-Up Guidance** → `src/components/ChatPanel.tsx` (lazy-loaded contextual chat preserving city, AQI, and household context while refusing off-topic prompts)

## Features

- Live CPCB AQI lookup via `gemini-2.5-flash` with Google Search grounding and verified `https://` source links, plus manual AQI fallback (`0–999`).
- Multilingual UI and assistant output in English (`en`), தமிழ் (`ta`), and हिन्दी (`hi`) with synchronized `<html lang>`.
- Structured JSON action plans (`responseSchema`) organized into keyboard-navigable ARIA tabs (`Daily Routine`, `Indoor Hacks`, `Sustainable Swaps`).
- Map-backed TTL caching (`15 min` AQI, `30 min` plan), `300 ms` debounced city validation, gzip compression (`compression`), asset `Cache-Control` policies, sliding-window rate limiting (`1 plan/10s`, `10 chats/min`), and light/dark mode (`prefers-reduced-motion` compliant).

## Architecture

```mermaid
flowchart LR
  UI["React UI (ProfileForm + profile/*, AqiRiskBanner, ImpactSummary, PlanTabs, Lazy ChatPanel)"]
  Hook["src/hooks/useCompanion.ts"]
  Client["src/services/apiClient.ts (TTL Cache + Rate Limiter + Validator)"]
  Server["Express src/server/app.ts + server.ts (/api/health, /api/aqi, /api/plan, /api/chat)"]
  Service["src/services/geminiService.ts (Only Gemini Caller + TTL Cache)"]
  Gemini["Gemini 2.5 Flash (Google Search Grounding + responseSchema + Chat)"]

  UI --> Hook --> Client
  Client -->|HTTPS JSON| Server
  Server --> Service
  Service -->|process.env.GEMINI_API_KEY| Gemini
```

## Google Services Used

- **Gemini API (`gemini-2.5-flash` via `@google/genai`)**: Powers structured JSON plan generation (`responseSchema`), Search-grounded AQI extraction, and scope-locked follow-up chat.
- **Google Search Grounding**: Supplies real-time CPCB AQI, particulate readings, 24-hour smog outlook, and verified source URLs.
- **Google Cloud Run**: Containerized multi-stage `node:20-alpine` runtime (`Dockerfile`, `.dockerignore`) running as non-root `node` user serving gzip-compressed static assets and `/api/*` proxy routes.

## Running Locally & Testing

```bash
npm install
npm run typecheck
npm run lint
npm run test:coverage
npm run build
npm run dev
```

## Evaluation Criteria Mapping

| Criterion             | Key Files                                                                                                                                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code Quality**      | `package.json` (`engines >= 20`), `eslint.config.js`, `.prettierrc`, `tsconfig.json`, `src/constants.ts`, `src/hooks/useCompanion.ts`, `src/components/profile/*`, `src/components/ErrorBoundary.tsx`             |
| **Security**          | `SECURITY.md`, `src/server/app.ts` (`10kb` limit, CSP, HSTS, COOP, `Permissions-Policy`, error sanitization), `server.ts` (fail-fast `GEMINI_API_KEY`), `Dockerfile` (non-root), `src/lib/validation.ts`          |
| **Efficiency**        | `src/server/app.ts` (`compression` gzip + static `Cache-Control`), minimal dependency footprint, `src/lib/cache.ts`, `src/services/apiClient.ts`, `src/services/geminiService.ts`, `src/App.tsx` (`React.lazy`)   |
| **Testing**           | `vitest.config.ts` (100% v8 coverage), `tests/server/app.test.ts` (`supertest`), `tests/components/profile/*`, `tests/lib/*`, `tests/services/*`, `tests/App.integration.test.tsx`, `.github/workflows/ci.yml`    |
| **Accessibility**     | `src/components/Header.tsx`, `src/components/ProfileForm.tsx`, `src/components/profile/*`, `src/components/AqiRiskBanner.tsx`, `src/components/ImpactSummary.tsx`, `src/components/PlanTabs.tsx`, `ChatPanel.tsx` |
| **Problem Alignment** | `README.md`, `src/lib/aqiBands.ts`, `src/lib/impact.ts`, `src/i18n/strings.ts`, `src/App.tsx`, `Dockerfile`, `.dockerignore`                                                                                      |
