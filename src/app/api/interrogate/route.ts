import { NextResponse } from "next/server";
import { detectUnlockedEvidence, getSuspect, type SuspectId } from "@/lib/game/case";
import { generateSuspectReply } from "@/lib/ai/gemini";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const suspectId = body.suspectId as SuspectId;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const turnCount = Number.isInteger(body.turnCount) ? Math.max(0, body.turnCount) : 0;
    const evidenceTitles = Array.isArray(body.evidenceTitles)
      ? body.evidenceTitles.filter((value: unknown): value is string => typeof value === "string").slice(0, 20)
      : [];

    if (!getSuspect(suspectId)) {
      return NextResponse.json({ error: "Choose a valid suspect." }, { status: 400 });
    }
    if (!message || message.length > 600) {
      return NextResponse.json({ error: "Your question must be between 1 and 600 characters." }, { status: 400 });
    }

    const reply = await generateSuspectReply({ suspectId, message, turnCount, evidenceTitles });
    const unlockedEvidence = detectUnlockedEvidence(turnCount + 1, suspectId, message);
    return NextResponse.json({
      reply,
      unlockedEvidence,
      suspectId,
      turnCount: turnCount + 1
    });
  } catch {
    return NextResponse.json({ error: "Could not process that question. Try again." }, { status: 500 });
  }
}
