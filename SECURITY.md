# Security Controls — SaafHawa

SaafHawa is built with defense-in-depth safeguards across the browser client, Express API server, and Gemini integration layer.

## Verified Security Controls

1. **Server-Side API Key Isolation & Fail-Fast Startup**
   - `GEMINI_API_KEY` is read exclusively inside `src/services/geminiService.ts` via `process.env.GEMINI_API_KEY` on the Express server (`server.ts` / `src/server/app.ts`).
   - `server.ts` fails fast at startup with exit code `1` if `GEMINI_API_KEY` is missing outside of `NODE_ENV=test`.
   - Browser bundles never import `@google/genai` or receive API keys.
   - `.gitignore` and `.dockerignore` exclude `.env*` (except `.env.example`), `node_modules/`, `dist/`, and `coverage/`.

2. **Strict Input Validation & Allow-Listing (`src/lib/validation.ts`)**
   - City names are trimmed, stripped of ASCII control characters, required non-empty, and capped at `80` characters.
   - Follow-up chat messages are trimmed, stripped of control characters, required non-empty, and capped at `500` characters.
   - Lifestyle fields (`commuteMode`, `outdoorActivity`, `homeType`, `budget`, `language`) are validated against strict `as const` allow-lists.
   - Geographic coordinates are bounded to latitude `[-90, 90]` and longitude `[-180, 180]`, and manual AQI values to `[0, 999]`.

3. **Prompt-Injection Defense (`src/lib/sanitize.ts`, `src/lib/promptBuilder.ts`)**
   - System instructions lock Gemini to air quality, winter smog safety, indoor air quality, and low-emission sustainability, instructing refusal of off-topic requests.
   - Untrusted user text has control characters stripped, delimiter angle brackets escaped, and is wrapped inside `<user_data field="...">...</user_data>` data delimiters.

4. **Model Output Schema Validation & XSS Prevention**
   - Structured plans use Gemini `responseSchema` (`Type` definitions) and are re-validated by `validateCompanionPlan` and `validateAqiReading` before entering React state.
   - All model text is rendered strictly via React JSX plain-text bindings — zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
   - Grounding source links pass through `sanitizeHttpsUrl`, permitting strictly `https:` URLs, blocking `javascript:`, `data:`, and `http:` schemes, and rendering with `rel="noopener noreferrer"`.

5. **HTTP Security Headers, Payload Limits & Error Sanitization (`src/server/app.ts`)**
   - Express sets strict response headers on all routes:
     - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`
     - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`
     - `Permissions-Policy`: `geolocation=(self), camera=(), microphone=()`
     - `Cross-Origin-Opener-Policy`: `same-origin`
     - `Referrer-Policy`: `strict-origin-when-cross-origin`
     - `X-Content-Type-Options`: `nosniff`
     - `x-powered-by` disabled.
   - `express.json({ limit: '10kb' })` rejects oversized bodies with HTTP `413` and malformed JSON with `400`.
   - Unknown `/api/*` endpoints return `404`; unexpected server errors return a generic `500` JSON payload with zero stack-trace leakage.
   - Client and server sliding-window rate limiters enforce `1 plan / 10s` and `10 chats / min` (HTTP `429`), and action buttons are disabled while requests are in flight.
   - Production container (`Dockerfile`) runs `node:20-alpine` as the non-root `node` user.
