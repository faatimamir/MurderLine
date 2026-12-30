import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST() {
  const supabase = createSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase server key is not configured." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("game_sessions")
    .insert({ case_id: "case-001" })
    .select("id, case_id, status, turn_count, discovered_evidence, accused_suspect, created_at, updated_at")
    .single();

  if (error) {
    console.error("Could not create MurderLine session:", error.message);
    return NextResponse.json({ error: "Could not start a saved game." }, { status: 500 });
  }
  return NextResponse.json({ session: data });
}

export async function GET(request: Request) {
  const supabase = createSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase server key is not configured." }, { status: 503 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "A valid session ID is required." }, { status: 400 });
  }

  const { data: session, error } = await supabase
    .from("game_sessions")
    .select("id, case_id, status, turn_count, discovered_evidence, accused_suspect, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Could not load MurderLine session:", error.message);
    return NextResponse.json({ error: "Could not load this saved game." }, { status: 500 });
  }
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  const { data: messages, error: messageError } = await supabase
    .from("interrogation_messages")
    .select("id, suspect_id, speaker, content, created_at")
    .eq("session_id", id)
    .order("created_at", { ascending: true });

  if (messageError) {
    console.error("Could not load interrogation history:", messageError.message);
    return NextResponse.json({ error: "Could not load interrogation history." }, { status: 500 });
  }
  return NextResponse.json({ session, messages: messages ?? [] });
}
