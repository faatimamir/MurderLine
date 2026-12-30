export type SuspectId = "elena" | "marcus" | "martha";
export type EvidenceId = "broken_watch" | "wet_cuff" | "ledger_page" | "key_log";

export type Suspect = {
  id: SuspectId;
  name: string;
  role: string;
  age: number;
  summary: string;
  publicAlibi: string;
  privateSecret: string;
  voice: string;
};

export type Evidence = {
  id: EvidenceId;
  title: string;
  description: string;
  foundAt: string;
  unlockAfter: number;
};

export const CASE_FILE = {
  id: "case-001",
  title: "The Midnight Murder",
  subtitle: "A locked study. Three stories. One timeline that cannot be true.",
  victim: "Arthur Whitmore",
  location: "Whitmore House — private study",
  discoveredAt: "11:40 PM",
  briefing:
    "Business magnate Arthur Whitmore was found dead in his locked study during a storm. The study door was locked when the housekeeper raised the alarm. Three people were inside the house. All three say they had no reason to hurt him.",
  solution: {
    killer: "elena" as SuspectId,
    motive: "Arthur had discovered that Elena was secretly transferring company funds into an account in her name. He planned to confront her and change his will the following morning.",
    method: "Elena used her knowledge of the old study key to enter before the storm, then staged the locked-room scene by locking the door from inside and leaving through the concealed connecting passage behind the bookcase.",
    timeline: [
      "10:05 PM — Marcus leaves the house after an argument with Arthur.",
      "10:20 PM — Martha hears raised voices from the study.",
      "10:35 PM — Elena claims she went upstairs and did not leave her room.",
      "10:50 PM — The study clock stops during the struggle.",
      "11:40 PM — Martha discovers Arthur and raises the alarm."
    ]
  }
};

export const SUSPECTS: Suspect[] = [
  {
    id: "elena",
    name: "Elena Whitmore",
    role: "Wife",
    age: 42,
    summary: "Composed, precise, and careful with her words. She says she was upstairs reading.",
    publicAlibi: "I went to my room at around 10:30 PM. I heard the storm, nothing else.",
    privateSecret: "Arthur found evidence that she had diverted company funds. She knows about the concealed passage behind the study bookcase.",
    voice: "Speak calmly and elegantly. Avoid direct answers when asked about money or the study. Never volunteer the concealed passage."
  },
  {
    id: "marcus",
    name: "Marcus Vale",
    role: "Business partner",
    age: 48,
    summary: "Impatient and defensive. He admits arguing with Arthur about the company.",
    publicAlibi: "I left at 10:05 PM. The argument was about a business deal, nothing more.",
    privateSecret: "He had a heated argument with Arthur over a failed investment, but he did leave before the murder.",
    voice: "Speak bluntly. Be defensive about the argument, but consistently state that you left at 10:05 PM."
  },
  {
    id: "martha",
    name: "Martha Ellis",
    role: "Housekeeper",
    age: 61,
    summary: "Observant and nervous. She knows the house better than anyone.",
    publicAlibi: "I was in the kitchen. I heard voices from the study, then silence.",
    privateSecret: "She saw Elena near the west corridor after 10:30 PM but is afraid of accusing the lady of the house.",
    voice: "Speak cautiously. Reveal details gradually when the detective asks about sounds, corridors, or what you saw."
  }
];

export const EVIDENCE: Evidence[] = [
  {
    id: "broken_watch",
    title: "The stopped watch",
    description: "Arthur's pocket watch stopped at 10:50 PM. Its cracked glass has a tiny trace of dark green fabric caught beneath it.",
    foundAt: "Victim",
    unlockAfter: 0
  },
  {
    id: "wet_cuff",
    title: "A damp green cuff",
    description: "A dark green thread matches the fabric caught in the watch. Elena's evening jacket has a freshly repaired cuff.",
    foundAt: "Upstairs dressing room",
    unlockAfter: 2
  },
  {
    id: "ledger_page",
    title: "The missing ledger page",
    description: "A torn ledger page records transfers from the company account to an account controlled by Elena.",
    foundAt: "Study fireplace",
    unlockAfter: 3
  },
  {
    id: "key_log",
    title: "The old key register",
    description: "A handwritten household note says Elena borrowed the old study key earlier that evening. The key was returned before the alarm.",
    foundAt: "Housekeeper's desk",
    unlockAfter: 4
  }
];

export const OPENING_LINES: Record<SuspectId, string> = {
  elena: "Detective, I have already told the police everything I know. Arthur was my husband. I cannot imagine who would do this.",
  marcus: "I assume I'm here because of the argument. Yes, we disagreed. No, I didn't kill him. I was gone before half past ten.",
  martha: "I wish I could help more, detective. I heard raised voices, but this house makes every sound travel when the weather turns."
};

export function getSuspect(id: string) {
  return SUSPECTS.find((suspect) => suspect.id === id);
}

export function getEvidence(id: string) {
  return EVIDENCE.find((item) => item.id === id);
}

export function detectUnlockedEvidence(turnCount: number, suspectId: SuspectId, message: string): Evidence[] {
  const text = message.toLowerCase();
  const unlocked: Evidence[] = [];
  if (turnCount >= 1 && (text.includes("watch") || text.includes("time") || suspectId === "marcus")) {
    unlocked.push(EVIDENCE[0]);
  }
  if (turnCount >= 2 && (text.includes("cuff") || text.includes("clothes") || text.includes("jacket") || suspectId === "elena")) {
    unlocked.push(EVIDENCE[1]);
  }
  if (turnCount >= 3 && (text.includes("money") || text.includes("ledger") || text.includes("account") || suspectId === "elena")) {
    unlocked.push(EVIDENCE[2]);
  }
  if (turnCount >= 4 && (text.includes("key") || text.includes("corridor") || text.includes("passage") || suspectId === "martha")) {
    unlocked.push(EVIDENCE[3]);
  }
  return unlocked;
}

export function fallbackReply(suspectId: SuspectId, message: string, turnCount: number): string {
  const text = message.toLowerCase();
  if (suspectId === "elena") {
    if (/money|ledger|account|transfer/.test(text)) return "Arthur handled the company's finances. I had no reason to look through his papers. Are you suggesting this has something to do with business?";
    if (/key|door|locked|bookcase|passage/.test(text)) return "The study has always had an old lock. I cannot explain how someone entered or left. I was upstairs, as I told you.";
    if (/watch|time|10:50|cuff|jacket|fabric/.test(text)) return "I wasn't in the study. I can't tell you what happened to his watch or his clothes.";
    return turnCount < 2 ? "I understand you have questions, but I have answered them. I was in my room after 10:30." : "You're looking for a connection that isn't there. I loved Arthur, despite our disagreements.";
  }
  if (suspectId === "marcus") {
    if (/10:05|left|leave|where/.test(text)) return "I left at 10:05. Check the front gate if you don't believe me. I had no reason to come back.";
    if (/argument|fight|business|deal/.test(text)) return "Arthur was going to pull out of our investment. We argued. It got loud, but I walked out. That's the whole story.";
    if (/watch|time|10:50/.test(text)) return "I was nowhere near the house at 10:50. Whatever happened to Arthur's watch happened after I left.";
    return "I have told you what I know. I left before the murder, and I expect you to verify that.";
  }
  if (/corridor|west|elena|lady|upstairs/.test(text)) return "I did see someone near the west corridor later that evening. I thought it was Mrs. Whitmore, but I didn't want to make trouble without being certain.";
  if (/voice|argument|hear|sound|study/.test(text)) return "There were raised voices from the study around 10:20. Later, I heard a door close. I couldn't make out every word.";
  if (/key|lock|door/.test(text)) return "There is an old key for the study. Mrs. Whitmore asked for it earlier that evening. She returned it before I found Mr. Whitmore.";
  return "I was in the kitchen for most of the evening. I heard the argument, and I remember seeing movement near the west corridor. I wish I had paid closer attention.";
}
