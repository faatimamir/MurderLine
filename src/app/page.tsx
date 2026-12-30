"use client";

import { useEffect, useMemo, useState } from "react";
import { CASE_FILE, EVIDENCE, OPENING_LINES, SUSPECTS, type EvidenceId, type SuspectId } from "@/lib/game/case";

type Message = { id: string; speaker: "detective" | "suspect"; text: string };
const STORAGE_KEY = "murderline-case-001";

export default function Home() {
  const [activeSuspect, setActiveSuspect] = useState<SuspectId>("elena");
  const [messages, setMessages] = useState<Record<SuspectId, Message[]>>({
    elena: [{ id: "opening-elena", speaker: "suspect", text: OPENING_LINES.elena }],
    marcus: [{ id: "opening-marcus", speaker: "suspect", text: OPENING_LINES.marcus }],
    martha: [{ id: "opening-martha", speaker: "suspect", text: OPENING_LINES.martha }]
  });
  const [question, setQuestion] = useState("");
  const [turnCount, setTurnCount] = useState(0);
  const [found, setFound] = useState<EvidenceId[]>(["broken_watch"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verdict, setVerdict] = useState<SuspectId | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"connecting" | "saved" | "local">("connecting");

  const suspect = SUSPECTS.find((item) => item.id === activeSuspect)!;
  const activeMessages = messages[activeSuspect];
  const foundEvidence = useMemo(() => EVIDENCE.filter((item) => found.includes(item.id)), [found]);

  useEffect(() => {
    let cancelled = false;
    async function restoreOrCreateSession() {
      const savedId = localStorage.getItem(`${STORAGE_KEY}-session`);
      if (savedId) {
        try {
          const response = await fetch(`/api/session?id=${encodeURIComponent(savedId)}`);
          if (response.ok) {
            const data = await response.json();
            if (cancelled) return;
            setSessionId(data.session.id);
            setTurnCount(data.session.turn_count);
            setFound(data.session.discovered_evidence.filter((id: string) => EVIDENCE.some((item) => item.id === id)));
            const restored: Record<SuspectId, Message[]> = {
              elena: [{ id: "opening-elena", speaker: "suspect", text: OPENING_LINES.elena }],
              marcus: [{ id: "opening-marcus", speaker: "suspect", text: OPENING_LINES.marcus }],
              martha: [{ id: "opening-martha", speaker: "suspect", text: OPENING_LINES.martha }]
            };
            for (const item of data.messages as Array<{id:string;suspect_id:SuspectId;speaker:"detective"|"suspect";content:string}>) {
              restored[item.suspect_id].push({ id: item.id, speaker: item.speaker, text: item.content });
            }
            setMessages(restored);
            if (data.session.accused_suspect) setVerdict(data.session.accused_suspect);
            setSaveStatus("saved");
            return;
          }
        } catch {}
      }
      try {
        const response = await fetch("/api/session", { method: "POST" });
        if (!response.ok) throw new Error("Persistence is not configured");
        const data = await response.json();
        if (cancelled) return;
        setSessionId(data.session.id);
        localStorage.setItem(`${STORAGE_KEY}-session`, data.session.id);
        setSaveStatus("saved");
      } catch {
        if (!cancelled) setSaveStatus("local");
      }
    }
    restoreOrCreateSession();
    return () => { cancelled = true; };
  }, []);

  function saveProgress(nextFound = found, nextCount = turnCount) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ found: nextFound, turnCount: nextCount }));
    } catch {}
  }

  async function interrogate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = question.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError("");
    setQuestion("");
    const detectiveMessage: Message = { id: crypto.randomUUID(), speaker: "detective", text: clean };
    setMessages((current) => ({ ...current, [activeSuspect]: [...current[activeSuspect], detectiveMessage] }));
    try {
      const response = await fetch("/api/interrogate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          suspectId: activeSuspect,
          message: clean,
          turnCount,
          evidenceTitles: foundEvidence.map((item) => item.title),\n          evidenceIds: found
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The suspect could not respond.");
      const replyMessage: Message = { id: crypto.randomUUID(), speaker: "suspect", text: data.reply };
      setMessages((current) => ({ ...current, [activeSuspect]: [...current[activeSuspect], replyMessage] }));
      const nextFound = [...new Set([...found, ...data.unlockedEvidence.map((item: { id: EvidenceId }) => item.id)])];
      const nextCount = turnCount + 1;
      setFound(nextFound);
      setTurnCount(nextCount);
      saveProgress(nextFound, nextCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function resetCase() {
    setMessages({
      elena: [{ id: "opening-elena", speaker: "suspect", text: OPENING_LINES.elena }],
      marcus: [{ id: "opening-marcus", speaker: "suspect", text: OPENING_LINES.marcus }],
      martha: [{ id: "opening-martha", speaker: "suspect", text: OPENING_LINES.martha }]
    });
    setQuestion("");
    setTurnCount(0);
    setFound(["broken_watch"]);
    setVerdict(null);
    setShowSolution(false);
    setError("");
    localStorage.removeItem(STORAGE_KEY);\n    localStorage.removeItem(`${STORAGE_KEY}-session`);\n    setSessionId(null);\n    setSaveStatus("connecting");\n    fetch("/api/session", { method: "POST" }).then(async (response) => { if (!response.ok) throw new Error(); return response.json(); }).then((data) => { setSessionId(data.session.id); localStorage.setItem(`${STORAGE_KEY}-session`, data.session.id); setSaveStatus("saved"); }).catch(() => setSaveStatus("local"));
  }

  async function makeAccusation(id: SuspectId) {\n    setVerdict(id);\n    if (sessionId) {\n      try {\n        const response = await fetch("/api/session/verdict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, suspectId: id }) });\n        if (!response.ok) setSaveStatus("local");\n      } catch { setSaveStatus("local"); }\n    }\n  }\n\n  const isCorrect = verdict === CASE_FILE.solution.killer;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">M</span><span>MURDER<span className="brand-light">LINE</span></span></a>
        <div className="top-meta"><span className="live-dot" /> CASE FILE 001 <span className="top-divider">/</span> THE MIDNIGHT MURDER <span className="top-divider">/</span> {saveStatus === "saved" ? "SAVED" : saveStatus === "connecting" ? "CONNECTING" : "LOCAL MODE"}</div>
        <button className="reset-button" onClick={resetCase}>Reset case ↺</button>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> COLD CASE UNIT · ACTIVE INVESTIGATION</div>
        <h1>Every suspect has<br /><em>a story.</em></h1>
        <p className="hero-copy">Three people. One locked room. Ask the right questions and find the lie.</p>
        <div className="case-strip">
          <div><span>VICTIM</span><strong>{CASE_FILE.victim}</strong></div>
          <div><span>LOCATION</span><strong>{CASE_FILE.location}</strong></div>
          <div><span>DISCOVERED</span><strong>{CASE_FILE.discoveredAt}</strong></div>
          <div><span>INTERROGATIONS</span><strong>{turnCount.toString().padStart(2, "0")}</strong></div>
        </div>
      </section>

      <div className="workspace">
        <aside className="left-column">
          <section className="panel briefing">
            <div className="panel-heading"><span>01 / CASE BRIEFING</span><span className="status-tag">OPEN</span></div>
            <h2>{CASE_FILE.title}</h2>
            <p>{CASE_FILE.briefing}</p>
            <div className="briefing-note"><span>!</span> The killer is one of the three people listed below. The facts of this case are fixed.</div>
          </section>

          <section className="panel suspects-panel">
            <div className="panel-heading"><span>02 / PERSONS OF INTEREST</span><span>{SUSPECTS.length} FILES</span></div>
            <div className="suspect-list">
              {SUSPECTS.map((item, index) => (
                <button key={item.id} className={`suspect-card ${activeSuspect === item.id ? "selected" : ""}`} onClick={() => setActiveSuspect(item.id)}>
                  <span className="suspect-number">0{index + 1}</span>
                  <span className="suspect-info"><strong>{item.name}</strong><small>{item.role} · {item.age}</small></span>
                  <span className="suspect-arrow">↗</span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel evidence-panel">
            <div className="panel-heading"><span>03 / EVIDENCE BOARD</span><span>{found.length} / {EVIDENCE.length} FOUND</span></div>
            <div className="evidence-list">
              {EVIDENCE.map((item, index) => {
                const discovered = found.includes(item.id);
                return <div className={`evidence-item ${discovered ? "discovered" : "locked"}`} key={item.id}>
                  <span className="evidence-index">{discovered ? "✓" : "0" + (index + 1)}</span>
                  <div><strong>{discovered ? item.title : "Undiscovered evidence"}</strong><small>{discovered ? item.foundAt : "Keep questioning to uncover clues"}</small></div>
                  <span className="evidence-state">{discovered ? "FOUND" : "LOCKED"}</span>
                  {discovered && <p>{item.description}</p>}
                </div>;
              })}
            </div>
          </section>
        </aside>

        <section className="panel interrogation">
          <div className="interrogation-head">
            <div><div className="panel-heading"><span>04 / INTERROGATION ROOM</span><span className="recording"><i /> RECORDING</span></div>
              <h2>{suspect.name}</h2><p>{suspect.role} · PERSON OF INTEREST</p></div>
            <div className="suspect-avatar">{suspect.name.split(" ").map((part) => part[0]).join("")}</div>
          </div>
          <div className="suspect-summary"><span>DETECTIVE'S NOTE</span>{suspect.summary}</div>
          <div className="chat-log" aria-live="polite">
            {activeMessages.map((message) => <div className={`chat-message ${message.speaker}`} key={message.id}>
              <span className="chat-label">{message.speaker === "detective" ? "YOU / DETECTIVE" : suspect.name.toUpperCase()}</span>
              <p>{message.text}</p>
            </div>)}
            {loading && <div className="chat-message suspect"><span className="chat-label">{suspect.name.toUpperCase()}</span><p className="typing">Thinking<span>.</span><span>.</span><span>.</span></p></div>}
          </div>
          <form className="question-form" onSubmit={interrogate}>
            <label htmlFor="question">ASK YOUR QUESTION</label>
            <div className="input-row"><input id="question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Where were you when the clock stopped?" maxLength={600} disabled={loading} /><button type="submit" disabled={loading || !question.trim()}>SEND ↗</button></div>
            {error && <p className="error-text">{error}</p>}
            <div className="prompt-hints"><button type="button" onClick={() => setQuestion("Tell me exactly where you were at 10:50 PM.")}>Ask about the timeline</button><button type="button" onClick={() => setQuestion("What do you know about the study key?")}>Ask about the key</button></div>
          </form>
        </section>
      </div>

      <section className="verdict-panel">
        <div><div className="panel-heading"><span>05 / FINAL ACCUSATION</span><span>WHEN YOU ARE READY</span></div><h2>Who killed Arthur Whitmore?</h2><p>Review the evidence, then name your suspect. You get one final accusation.</p></div>
        <div className="verdict-actions">
          {!verdict ? SUSPECTS.map((item) => <button key={item.id} onClick={() => makeAccusation(item.id)}>{item.name} <span>→</span></button>) : <div className="verdict-result"><strong>{isCorrect ? "CASE SOLVED" : "WRONG ACCUSATION"}</strong><p>{isCorrect ? "You identified the killer." : "The evidence doesn't support your accusation."}</p><button onClick={() => setShowSolution((value) => !value)}>{showSolution ? "Hide case notes" : "Reveal case notes"}</button></div>}
        </div>
        {showSolution && <div className="solution-notes"><h3>Case notes: Elena Whitmore</h3><p><strong>Motive:</strong> {CASE_FILE.solution.motive}</p><p><strong>Method:</strong> {CASE_FILE.solution.method}</p><p><strong>Timeline:</strong></p><ol>{CASE_FILE.solution.timeline.map((item) => <li key={item}>{item}</li>)}</ol></div>}
      </section>
      <footer><span>MURDERLINE / CASE 001</span><span>FICTIONAL CASE · BUILT FOR INTERACTIVE INVESTIGATION</span></footer>
    </main>
  );
}
