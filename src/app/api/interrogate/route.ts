import { NextResponse } from "next/server";
import { detectUnlockedEvidence, getSuspect, type SuspectId } from "@/lib/game/case";
import { generateSuspectReply } from "@/lib/ai/gemini";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const suspectId = body.suspectId as SuspectId;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const turnCount = Number.isInteger(body.turnCount) ? Math.max(0, body.turnCount) : 0;
    const sessionId = typeof body.sessionId === "string" && /^[0-9a-f-]{36}$/i.test(body.sessionId) ? body.sessionId : null;
    const evidenceIds = Array.isArray(body.evidenceIds) ? body.evidenceIds.filter((value: unknown): value is string => typeof value === "string").slice(0, 20) : [];\n    const evidenceTitles = Array.isArray(body.evidenceTitles)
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

    if (sessionId) {
      const supabase = createSupabaseAdmin();
      if (supabase) {
        const { error: saveError } = await supabase.from("interrogation_messages").insert([
          { session_id: sessionId, suspect_id: suspectId, speaker: "detective", content: message },
          { session_id: sessionId, suspect_id: suspectId, speaker: "suspect", content: reply }
        ]);
        if (saveError) console.error("Could not save interrogation messages:", saveError.message);

        const { error: updateError } = await supabase.from("game_sessions").update({
          turn_count: turnCount + 1,
          discovered_evidence: Array.from(new Set([...evidenceIds, ...unlockedEvidence.map((item) => item.id)])),
          updated_at: new Date().toISOString()
        }).eq("id", sessionId);
        if (updateError) console.error("Could not update saved game:", updateError.message);
      }
    }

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
