import { upgradeWebSocket, type WebSocketData } from "@vercel/functions";
import twilio from "twilio";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { generateSuspectReply } from "@/lib/ai/gemini";
import { EVIDENCE, OPENING_LINES, SUSPECTS, detectUnlockedEvidence, type SuspectId } from "@/lib/game/case";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RelayMessage = {
  type?: string;
  voicePrompt?: string;
  last?: boolean;
  callSid?: string;
  sessionId?: string;
  customParameters?: Record<string, string>;
  digit?: string;
};

function validTwilioHandshake(request: Request) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  const signature = request.headers.get("x-twilio-signature");
  if (!token || !signature) return false;
  return twilio.validateRequest(token, signature, request.url, {});
}

function chooseSuspect(text: string): SuspectId | null {
  const value = text.toLowerCase();
  if (/\b(elena|mrs\.? whitmore)\b/.test(value)) return "elena";
  if (/\b(marcus|mr\.? vale)\b/.test(value)) return "marcus";
  if (/\b(martha|housekeeper)\b/.test(value)) return "martha";
  return null;
}

export async function GET(request: Request) {
  if (!validTwilioHandshake(request)) {
    return new Response("Forbidden", { status: 403 });
  }

  return upgradeWebSocket((socket) => {
    let sessionId: string | null = null;
    let sessionPromise: Promise<void> | null = null;
    let verdictMade = false;
    let activeSuspect: SuspectId | null = null;
    let turnCount = 0;
    let evidenceIds: string[] = ["broken_watch"];
    let ready = false;
    let busy = false;
    const supabase = createSupabaseAdmin();

    const speak = (token: string) => {
      if (socket.readyState === 1) {
        socket.send(JSON.stringify({ type: "text", token, last: true, interruptible: true }));
      }
    };

    const saveTurn = async (suspectId: SuspectId, question: string, reply: string) => {
      if (!supabase || !sessionId) return;
      const { error: messageError } = await supabase.from("interrogation_messages").insert([
        { session_id: sessionId, suspect_id: suspectId, speaker: "detective", content: question.slice(0, 2000) },
        { session_id: sessionId, suspect_id: suspectId, speaker: "suspect", content: reply.slice(0, 2000) }
      ]);
      if (messageError) console.error("Voice transcript save failed:", messageError.message);
      const { error: updateError } = await supabase.from("game_sessions").update({
        turn_count: turnCount,
        discovered_evidence: evidenceIds,
        updated_at: new Date().toISOString()
      }).eq("id", sessionId);
      if (updateError) console.error("Voice session update failed:", updateError.message);
    };

    const handlePrompt = async (text: string) => {
      const requestedSuspect = chooseSuspect(text);
      if (requestedSuspect && requestedSuspect !== activeSuspect) {
        activeSuspect = requestedSuspect;
        speak(OPENING_LINES[requestedSuspect]);
        return;
      }
      if (!activeSuspect) {
        speak("Please choose one of the three suspects: Elena Whitmore, Marcus Vale, or Martha Ellis.");
        return;
      }
      if (busy) {
        speak("One moment, detective. Let me finish that thought.");
        return;
      }
      busy = true;
      try {
        if (sessionPromise) await sessionPromise;
        if (verdictMade) {
          speak("This case has already been closed. Thank you for helping with the investigation.");
          return;
        }
        const accusation = chooseSuspect(text);
        if (accusation && /accuse|killer|murderer|did it|responsible/i.test(text)) {
          verdictMade = true;
          const correct = accusation === "elena";
          if (supabase && sessionId) {
            await supabase.from("game_sessions").update({
              accused_suspect: accusation,
              status: correct ? "solved" : "failed",
              updated_at: new Date().toISOString()
            }).eq("id", sessionId);
          }
          speak(correct
            ? "Your accusation is correct. Elena Whitmore killed Arthur. Arthur had discovered that she was diverting company funds, and she used the concealed passage behind the bookcase to stage the locked room. Case solved, detective."
            : "That accusation is incorrect. The evidence does not support that suspect. Review what you have learned and make another accusation.");
          return;
        }
        const suspect = SUSPECTS.find((item) => item.id === activeSuspect)!;
        const discoveredTitles = EVIDENCE.filter((item) => evidenceIds.includes(item.id)).map((item) => item.title);
        const reply = await generateSuspectReply({
          suspectId: activeSuspect,
          message: text,
          turnCount,
          evidenceTitles: discoveredTitles
        });
        turnCount += 1;
        const newlyFound = detectUnlockedEvidence(turnCount, activeSuspect, text);
        evidenceIds = Array.from(new Set([...evidenceIds, ...newlyFound.map((item) => item.id)]));
        await saveTurn(activeSuspect, text, reply);
        speak(reply);
      } catch (error) {
        console.error("MurderLine voice turn failed:", error);
        speak("I'm sorry, detective. I lost my train of thought. Could you ask that again?");
      } finally {
        busy = false;
      }
    };

    socket.on("message", (data: WebSocketData) => {
      let message: RelayMessage;
      try {
        message = JSON.parse(data.toString()) as RelayMessage;
      } catch {
        return;
      }

      if (message.type === "setup" && !ready) {
        ready = true;
        if (supabase) {
          sessionPromise = supabase.from("game_sessions").insert({ case_id: "case-001" })
            .select("id").single()
            .then(({ data: session, error }) => {
              if (error) console.error("Could not create voice game session:", error.message);
              else sessionId = session.id;
            });
        }
        return;
      }

      if (message.type === "prompt" && message.last === true && typeof message.voicePrompt === "string") {
        void handlePrompt(message.voicePrompt.trim().slice(0, 600));
      }

      if (message.type === "dtmf" && message.digit === "0") {
        speak("Say Elena, Marcus, or Martha to switch suspects.");
      }

      if (message.type === "error") {
        console.error("Twilio ConversationRelay error:", message);
      }
    });

    socket.on("close", () => {
      ready = false;
    });
  });
}
