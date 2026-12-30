# MurderLine voice setup

MurderLine uses Twilio ConversationRelay for speech recognition and speech playback. The Next.js app serves the HTTP TwiML webhook and WebSocket endpoint on Vercel.

## Vercel environment variables

Set these for Production, Preview, and Development:

- `TWILIO_AUTH_TOKEN` — the Auth Token from Twilio Console. Keep it server-side.
- `GEMINI_API_KEY` — enables generated suspect dialogue. The deterministic fallback works without it.
- `GEMINI_MODEL` — optional; defaults to `gemini-2.5-flash`.
- `SUPABASE_URL` and `SUPABASE_SECRET_KEY` — required for saving voice sessions.

## Twilio number configuration

1. In Twilio Console, enable the Predictive and Generative AI/ML Features Addendum for ConversationRelay.
2. Open the phone number's Voice configuration.
3. Set **A call comes in** to **Webhook**.
4. Use `https://YOUR-VERCEL-DOMAIN/api/voice` with method **HTTP POST**.
5. Save. Call the number and choose Elena, Marcus, or Martha when the dispatcher answers.

ConversationRelay uses this WebSocket endpoint: `wss://YOUR-VERCEL-DOMAIN/api/voice/ws`. The webhook generates the URL automatically from the incoming request host.

## How the call works

Twilio transcribes the caller's speech and sends completed turns to the WebSocket endpoint. MurderLine routes the caller to a suspect, sends the transcript to Gemini, and returns the suspect's spoken reply. Twilio handles speech synthesis. Interrogation messages and evidence progress are saved in Supabase when the server secret is configured.

## Security

The HTTP webhook and WebSocket handshake validate Twilio's `X-Twilio-Signature` using `TWILIO_AUTH_TOKEN`. Never expose this value as a `NEXT_PUBLIC_` variable or commit it to Git.
