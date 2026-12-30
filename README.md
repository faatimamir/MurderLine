# MurderLine

**Every suspect has a story. One of them is lying.**

MurderLine is an interactive detective game. Interrogate suspects, inspect evidence, connect contradictions, and make an accusation. The first version runs in the browser; AI dialogue is optional and powered by Gemini when a server-side API key is configured.

## Stack

- Next.js App Router + TypeScript
- Vercel serverless route handlers
- Gemini API for suspect dialogue (optional)
- Supabase schema included for persistent sessions (database connection can be added after selecting the project)

## Local setup

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add `GEMINI_API_KEY` to enable generated dialogue. The game has a deterministic fallback when no key is configured.
5. Run `npm run dev` and open http://localhost:3000.

## Environment variables

See `.env.example`. Never expose Gemini or Supabase service credentials through a `NEXT_PUBLIC_` variable.

## Gameplay rules

The case file in `src/lib/game/case.ts` is the source of truth. Suspect dialogue may vary, but the killer, timeline, evidence, and contradictions are fixed. AI output is treated as dialogue only; it cannot create evidence or change the solution.

## Deploy to Vercel

Import this GitHub repository into Vercel. Add the environment variables from `.env.example` in Project Settings → Environment Variables, then deploy. The browser game works without Supabase or Gemini; Gemini adds more varied suspect responses.

## Current scope

- Case 001: The Midnight Murder
- Three suspects with fixed alibis and secrets
- Evidence discovery and contradiction tracking
- Accusation and case resolution
- Optional Gemini-backed suspect responses
- Supabase SQL schema prepared, not applied to any project yet
