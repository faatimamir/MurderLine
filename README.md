# MurderLine

**Every suspect has a story. One of them is lying.**

MurderLine is a voice-first detective game. Call the Twilio number, choose a suspect, question them out loud, uncover clues, and decide who killed Arthur Whitmore. The browser interrogation remains available as a second way to play.

## Stack

- Next.js App Router + TypeScript on Vercel
- Twilio ConversationRelay for phone speech recognition and speech synthesis
- Gemini for suspect dialogue, with deterministic fallback responses
- Supabase Postgres for game sessions, evidence progress, and interrogation transcripts

## Local setup

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `TWILIO_AUTH_TOKEN`.
5. Run `npm run dev` for the browser game. For Vercel WebSocket local testing, use the Vercel CLI version 54.14.2 or newer and run `vercel dev`.

## Twilio setup

Follow [docs/twilio-setup.md](docs/twilio-setup.md). Configure the Twilio phone number's incoming Voice webhook as:

`https://YOUR-VERCEL-DOMAIN/api/voice`

Use HTTP POST. The app generates the secure WebSocket URL automatically.

## Security

Gemini and Supabase secret keys and the Twilio Auth Token are server-only. Never use a `NEXT_PUBLIC_` prefix for them. The TwiML webhook and ConversationRelay WebSocket handshake validate Twilio's `X-Twilio-Signature`.

## Case 001

The Midnight Murder has three suspects: Elena Whitmore, Marcus Vale, and Martha Ellis. The fixed case file controls the timeline, killer, and evidence. AI dialogue can vary, but it cannot change the canonical solution.
