import "server-only";
import { fallbackReply, getSuspect, type SuspectId } from "@/lib/game/case";

type DialogueInput = {
  suspectId: SuspectId;
  message: string;
  turnCount: number;
  evidenceTitles: string[];
};

export async function generateSuspectReply(input: DialogueInput): Promise<string> {
  const suspect = getSuspect(input.suspectId);
  if (!suspect) throw new Error("Unknown suspect");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallbackReply(input.suspectId, input.message, input.turnCount);

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = [
    "You are an actor playing a suspect in a fictional detective game called MurderLine.",
    "Stay in character and answer the detective's latest question in 1-4 concise sentences.",
    "Never invent physical evidence, dates, events, or facts. Do not change the fixed case timeline.",
    "Only reveal your character's private secret when the question reasonably probes it.",
    "Do not reveal the killer or the complete solution. You may lie or evade only in ways consistent with the character.",
    "Character profile:",
    `Name: ${suspect.name}; role: ${suspect.role}; age: ${suspect.age}.`,
    `Public alibi: ${suspect.publicAlibi}`,
    `Private information: ${suspect.privateSecret}`,
    `Performance direction: ${suspect.voice}`,
    `Evidence already discovered by detective: ${input.evidenceTitles.join(", ") || "none"}`,
    `Detective's question: ${input.message}`,
    "Respond with dialogue only."
  ].join("\n");

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 180 }
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      console.error("Gemini request failed:", response.status);
      return fallbackReply(input.suspectId, input.message, input.turnCount);
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim();
    return text || fallbackReply(input.suspectId, input.message, input.turnCount);
  } catch (error) {
    console.error("Gemini dialogue error:", error);
    return fallbackReply(input.suspectId, input.message, input.turnCount);
  }
}
