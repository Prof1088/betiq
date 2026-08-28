# BetIQ — AI Sports Intelligence

**Don't Guess. Analyze.**

A production-ready, mobile-first SaaS platform that uses statistics, AI models, and data to help you understand football matches, probability, and risk.

> ⚠️ **18+** | Gambling involves financial risk | No prediction is guaranteed | Never bet money you cannot afford to lose

---

## Quick Start (Production Build)

The project compiles cleanly in production mode:

```bash
npm install
npm run build   # → exit code 0, .next/BUILD_ID generated
```

The build was verified with:
- `tsc --noEmit` — **0 errors**
- `next build` — **exit code 0** (`.next/BUILD_ID` generated)

## Running Locally (requires Docker or PostgreSQL + Redis)

### Prerequisites
- **Docker** + `docker compose` (see `docker-compose.yml`) — *easiest*
- **OR** PostgreSQL ≥ 14 + Redis manually running

### Steps

1. Copy env and fill in secrets:

```bash
cp .env.example .env
# Edit .env — SESSION_SECRET, ADMIN_PASSWORD, MPESA keys, sports/AI keys as needed
```

2. **One-command start (Docker)** — recommended:

```bash
docker compose up -d
docker compose exec app npm run dev
```

3. **Manual start (no Docker)** — run PostgreSQL + Redis yourself, then:

```bash
npx prisma db push
npx prisma db seed
npm run dev
```

4. Visit → http://localhost:3000
   - Register → confirm 18+ → **admin@betiq.co.ke** auto-promoted
   - Explore matches, predictions, performance
   - Upgrade → "Pay with M-PESA" (simulated mode)
   - `/admin` for the full dashboard

### Environment Modes

| Setting | Values | Notes |
|---|---|---|
| `MPESA_ENVIRONMENT` | `simulated` / `sandbox` / `production` | `simulated` runs the **full real callback code path** for local testing — no M-PESA prompt, but all webhook/validation/subscription logic executes |
| `SPORTS_DATA_PROVIDER` | `mock` / `apifootball` / `footballdata` / `sportmonks` | `mock` = demo data with site-wide "DEMO DATA" banner (§72). Supply a real key for live data |
| `AI_PROVIDER` | `openai` / `anthropic` / `gemini` | Optional — template fallback used when absent |

### Adding Real API Keys

**M-PESA**: Register at [developer.safaricom.co.ke](https://developer.safaricom.co.ke), create an app, enable *Lipa na M-PESA Online*, then set:

```
MPESA_ENVIRONMENT=sandbox          # or production after go-live
MPESA_CONSUMER_KEY=…               # from your Daraja app
MPESA_CONSUMER_SECRET=…
MPESA_SHORTCODE=174379         # sandbox test paybill; your real paybill after go-live
MPESA_PASSKEY=…                   # sandbox passkey from the app page
MPESA_CALLBACK_URL=https://your-domain.com/api/payments/mpesa/callback  # must be public HTTPS
```

**Sports Data** (one is enough):

```
SPORTS_DATA_PROVIDER=apifootball
APIFOOTBALL_KEY=your_key_here
```

## Architecture

```
UI (Next.js App Router, mobile-first)
→ Application Logic (route handlers / server components)
  → Domain Services (subscription, predictions, results, payments)
    → Prediction Engine (Poisson DC + form ensemble → calibrate → risk/value/confidence/verdict/AVOID)
    → AI narration (LLM or template — engine facts only, never invents stats)
    → Sports Data Layer (provider interface + Redis/memory cache)
      → External Providers (Daraja M-PESA, API-Football/football-data/Sportmonks, OpenAI/Anthropic/Gemini)
```

### Key Files
| Module | Responsibility |
|---|---|
| `src/lib/engine/` | Math model: Poisson + form → ensemble → all §22-28 scores |
| `src/lib/sports/` | Provider abstraction + mock DEMO data |
| `src/lib/mpesa/` | Daraja STK + idempotent §53 callback |
| `src/lib/ai/` | LLM/template explanation, slip analysis, accumulator |
| `src/lib/jobs/` | Daily pipeline worker + settlement/expiry sweeps |
| `src/lib/auth/` | Session guard w/ dynamic cookie import (SSR + RSC safe) |
| `prisma/schema.prisma` | 34 models, UUIDs, indexes, all spec enums |

## License

Internal IP — BetIQ product specification.