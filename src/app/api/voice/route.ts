import { NextResponse } from "next/server";
import twilio from "twilio";

export const runtime = "nodejs";

function validateTwilioRequest(request: Request, params: Record<string, string>) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const signature = request.headers.get("x-twilio-signature");
  if (!authToken || !signature) return false;
  return twilio.validateRequest(authToken, signature, request.url, params);
}

export async function POST(request: Request) {
  const form = await request.formData();
  const params = Object.fromEntries(Array.from(form.entries()).map(([key, value]) => [key, String(value)]));
  if (!validateTwilioRequest(request, params)) {
    return new NextResponse("Invalid Twilio signature", { status: 403 });
  }

  const host = new URL(request.url).host;
  const wsUrl = `wss://${host}/api/voice/ws`;
  const response = new twilio.twiml.VoiceResponse();
  const connect = response.connect();
  connect.conversationRelay({
    url: wsUrl,
    welcomeGreeting: "Welcome to MurderLine. I'm the case dispatcher. Arthur Whitmore is dead, and three people are under suspicion. Say Elena, Marcus, or Martha to begin questioning. Who would you like to interrogate?",
    language: "en-US",
    ttsProvider: "Google",
    voice: "en-US-Chirp3-HD-Aoede",
    interruptible: "speech",
    dtmfDetection: true
  });
  return new NextResponse(response.toString(), {
    headers: { "Content-Type": "text/xml; charset=utf-8" }
  });
}

export async function GET() {
  return NextResponse.json({ service: "MurderLine Twilio Voice", status: "ready", websocket: "/api/voice/ws" });
}
