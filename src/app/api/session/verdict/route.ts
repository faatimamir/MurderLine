import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import type { SuspectId } from "@/lib/game/case";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = createSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase server key is not configured." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  const suspectId = body?.suspectId as SuspectId;
  if (!/^[0-9a-f-]{36}$/i.test(sessionId) || !["elena", "marcus", "martha"].includes(suspectId)) {
    return NextResponse.json({ error: "Invalid accusation." }, { status: 400 });
  }

  const { error } = await supabase.from("game_sessions").update({
    accused_suspect: suspectId,
    status: suspectId === "elena" ? "solved" : "failed",
    updated_at: new Date().toISOString()
  }).eq("id", sessionId);

  if (error) {
    console.error("Could not save accusation:", error.message);
    return NextResponse.json({ error: "Could not save the accusation." }, { status: 500 });
  }
  return NextResponse.json({ saved: true });
}
