/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Send, ArrowRight, User, AlertCircle, Sparkles } from "lucide-react";
import Logo from "./Logo";
import { InterviewPhase, InterviewSession, ChatMessage, InterviewEvaluation } from "../types";
import VoiceVisualizer from "./VoiceVisualizer";
import CodeEditor from "./CodeEditor";
import { apiFetch } from "../api";

interface InterviewRoomProps {
  session: InterviewSession;
  onSessionUpdated: (session: InterviewSession) => void;
  onEvaluationCompleted: (evaluation: any) => void;
  onExit: () => void;
}

interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: {
    [key: number]: {
      [key: number]: { transcript: string };
      isFinal: boolean;
    };
  };
}

interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: () => void;
  onresult: (event: ISpeechRecognitionEvent) => void;
  onerror: (event: any) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

export default function InterviewRoom({
  session,
  onSessionUpdated,
  onEvaluationCompleted,
  onExit,
}: InterviewRoomProps) {
  const [currentCode, setCurrentCode] = useState(session.currentCode);
  const [inputText, setInputText] = useState("");
  const [isMicActive, setIsMicActive] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [geminiVoiceEnabled, setGeminiVoiceEnabled] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEndingSession, setIsEndingSession] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeSpeechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isMicDesiredRef = useRef(false);

  const voiceVisualState: "idle" | "listening" | "speaking" | "processing" = isProcessing
    ? "processing"
    : isSpeaking
    ? "speaking"
    : isMicActive
    ? "listening"
    : "idle";

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition() as ISpeechRecognition;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";
      recognition.onstart = () => { setIsMicActive(true); setErrorMessage(null); };
      recognition.onresult = async (event: ISpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) { setIsProcessing(true); await sendChatMessage(transcript); }
      };
      recognition.onerror = (event: any) => {
        if (event.error === "not-allowed" || event.error === "audio-capture") {
          setErrorMessage(`Mic error: ${event.error}. Please check permissions.`);
          isMicDesiredRef.current = false;
          setIsMicActive(false);
        }
      };
      recognition.onend = () => {
        if (isMicDesiredRef.current) {
          setTimeout(() => {
            if (isMicDesiredRef.current && recognitionRef.current) {
              try { recognitionRef.current.start(); } catch {}
            }
          }, 150);
        } else {
          setIsMicActive(false);
        }
      };
      recognitionRef.current = recognition;
    } else {
      setErrorMessage("Voice Recognition not supported. Use manual keyboard input.");
    }

    if (session.chatHistory.length === 2 && session.chatHistory[1].sender === "agent") {
      speakText(session.chatHistory[1].text);
    }

    return () => {
      isMicDesiredRef.current = false;
      try { recognitionRef.current?.stop(); } catch {}
      if (activeSpeechUtteranceRef.current) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [session.chatHistory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentCode !== session.currentCode) updateCodeOnServer(currentCode);
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentCode]);

  const updateCodeOnServer = async (code: string) => {
    try {
      await apiFetch(`/api/sessions/${session.id}/code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phase: session.currentPhase }),
      });
    } catch {}
  };

  const speakTextBrowser = (text: string, onEndCallback?: () => void) => {
    if (isSpeakerMuted) { onEndCallback?.(); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1.0;
    utterance.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices();
    const googleVoice = voices.find(v => v.name.includes("Google US English") || v.name.includes("Natural"));
    if (googleVoice) utterance.voice = googleVoice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => { setIsSpeaking(false); onEndCallback?.(); };
    utterance.onerror = () => { setIsSpeaking(false); onEndCallback?.(); };
    activeSpeechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const playPCMAudio = async (base64Data: string, onEndCallback?: () => void) => {
    try {
      if (isSpeakerMuted) { onEndCallback?.(); return; }
      setIsSpeaking(true);
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioCtx = audioContextRef.current;
      const binaryStr = atob(base64Data);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
      const numSamples = binaryStr.length / 2;
      const float32Data = new Float32Array(numSamples);
      const dataView = new DataView(bytes.buffer);
      for (let i = 0; i < numSamples; i++) float32Data[i] = dataView.getInt16(i * 2, true) / 32768.0;
      const audioBuffer = audioCtx.createBuffer(1, numSamples, 24000);
      audioBuffer.getChannelData(0).set(float32Data);
      const sourceNode = audioCtx.createBufferSource();
      sourceNode.buffer = audioBuffer;
      sourceNode.connect(audioCtx.destination);
      sourceNode.onended = () => { setIsSpeaking(false); onEndCallback?.(); };
      sourceNode.start();
    } catch { setIsSpeaking(false); onEndCallback?.(); }
  };

  const speakText = (text: string, base64Audio?: string) => {
    if (base64Audio) playPCMAudio(base64Audio);
    else speakTextBrowser(text);
  };

  const converseSimulated = (speechText: string) => {
    const candidateMsg: ChatMessage = {
      id: `sim-msg-cand-${Date.now()}`,
      sender: "candidate",
      text: speechText,
      timestamp: new Date().toLocaleTimeString(),
      phase: session.currentPhase,
    };

    let nextPhase = session.currentPhase;
    let agentResponseText = "";
    const speechLower = speechText.toLowerCase();
    const hintsList = ["Think about standard pointer techniques.", "Consider caching previous results."];

    if (session.currentPhase === InterviewPhase.INTRODUCTION) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `Sure! Here's a hint: ${hintsList[0]}\n\nHow do you plan to handle this? Tell me your approach, and when ready we can jump into coding.`;
      } else {
        agentResponseText = `Great initial analysis! Let's move to implementation.\n\nThe starter code is loaded in the editor. Please start writing your solution and explain your approach as you code!`;
        nextPhase = InterviewPhase.CODING;
      }
    } else if (session.currentPhase === InterviewPhase.CODING) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `No problem! Try this: ${hintsList[1]}\n\nDoes that help? Keep going — you're doing great!`;
      } else if (currentCode === session.currentCode) {
        agentResponseText = `I see you're explaining your approach, but the editor still has the starter template. Let's write some code in the workspace on the right!`;
      } else {
        agentResponseText = `Your implementation is coming together nicely!\n\nLet's move to refinement. How does your code handle empty input, null references, or edge boundaries?`;
        nextPhase = InterviewPhase.REFINEMENT;
      }
    } else if (session.currentPhase === InterviewPhase.REFINEMENT) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `Consider testing with simple values like an empty structure or index 0. Does your logic handle these?`;
      } else {
        agentResponseText = `Excellent edge case analysis! That makes the code very robust.\n\nTo wrap up — how would you scale this in a distributed environment or for files larger than memory?`;
        nextPhase = InterviewPhase.WRAP_UP;
      }
    } else {
      agentResponseText = `Great discussion on scaling! You've shown impressive technical depth.\n\nWe've completed all stages. Click "Conclude Interview" in the top right to submit and generate your evaluation report. Excellent work!`;
    }

    const agentMsg: ChatMessage = {
      id: `sim-msg-agent-${Date.now()}`,
      sender: "agent",
      text: agentResponseText,
      timestamp: new Date().toLocaleTimeString(),
      phase: nextPhase,
    };

    onSessionUpdated({ ...session, currentPhase: nextPhase, chatHistory: [...session.chatHistory, candidateMsg, agentMsg], currentCode });
    setIsProcessing(false);
    speakText(agentResponseText);
  };

  const sendChatMessage = async (speechText: string) => {
    if (!speechText.trim()) return;
    setIsProcessing(true);
    window.speechSynthesis.cancel();

    if (session.id.startsWith("sim-session-")) {
      setTimeout(() => converseSimulated(speechText), 800);
      return;
    }

    try {
      const response = await apiFetch("/api/interview/converse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.id, candidateSpeech: speechText, currentCode, voiceEnabled: geminiVoiceEnabled }),
      });
      if (!response.ok) throw new Error("Converse endpoint returned non-ok status");
      const data = await response.json();
      const sessionResponse = await apiFetch(`/api/sessions/${session.id}`);
      const updatedSession = await sessionResponse.json();
      onSessionUpdated(updatedSession);
      setIsProcessing(false);
      speakText(data.agentResponse, data.audioBase64);
    } catch (err: any) {
      setErrorMessage(`Failed to get response: ${err.message || err}`);
      setIsProcessing(false);
    }
  };

  const handleManualSend = async () => {
    if (!inputText.trim()) return;
    const textToSend = inputText;
    setInputText("");
    await sendChatMessage(textToSend);
  };

  const handleMicToggle = () => {
    if (!recognitionRef.current) { setErrorMessage("Voice not supported. Type manually."); return; }
    if (isMicActive) {
      isMicDesiredRef.current = false;
      setIsMicActive(false);
      try { recognitionRef.current.stop(); } catch {}
    } else {
      isMicDesiredRef.current = true;
      setIsMicActive(true);
      window.speechSynthesis.cancel();
      try { recognitionRef.current.start(); } catch {}
    }
  };

  const handleSpeakerToggle = () => {
    const nextVal = !isSpeakerMuted;
    setIsSpeakerMuted(nextVal);
    if (nextVal) window.speechSynthesis.cancel();
  };

  const handleRequestHint = () => sendChatMessage("Could you give me a small hint? I'm slightly stuck.");

  const generateSimulatedEvaluation = (sessionObj: InterviewSession): InterviewEvaluation => {
    const didCodeChange = sessionObj.currentCode.length > 100 && sessionObj.currentCode !== sessionObj.challengeDescription;
    const pbScore = didCodeChange ? 8 : 4;
    const commScore = sessionObj.chatHistory.length > 5 ? 9 : 5;
    const codeQScore = didCodeChange ? 7 : 3;
    const compScore = 8;
    const overallScore = Math.round((pbScore + commScore + codeQScore + compScore) / 4);
    return {
      scores: { overall: overallScore, problemSolving: pbScore, communication: commScore, codeQuality: codeQScore, composure: compScore },
      summary: didCodeChange
        ? `The candidate demonstrated strong fundamentals on "${sessionObj.challengeTitle}", communicated clearly, and implemented a functional solution.`
        : `The candidate struggled to complete the implementation of "${sessionObj.challengeTitle}" but communicated their intent well.`,
      strengths: ["Strong verbal communication", "Cooperative attitude", didCodeChange ? "Clean code structure" : "Clear high-level explanation"],
      weaknesses: [didCodeChange ? "Could explore further optimizations" : "Did not submit a functional solution", "Slight hesitation on edge cases"],
      verdict: (overallScore >= 7 ? "Hire" : "No Hire") as any,
      suggestedLevel: overallScore >= 8 ? "L4 Mid-Level Software Engineer" : "L3 Associate Software Engineer",
      detailedCritiques: [
        { category: "problem_solving", score: pbScore, title: "Algorithmic Analysis", positiveFeedback: "Accurate initial logic and structured planning.", areasToImprove: "Dry-run edge boundaries before finalising." },
        { category: "communication", score: commScore, title: "Verbal Articulation", positiveFeedback: "Elegant walk-through of the code structure.", areasToImprove: "Link code constructs to complexity assertions." },
        { category: "code_quality", score: codeQScore, title: "Code Cleanliness", positiveFeedback: "Avoided global scope pollution, clean naming.", areasToImprove: "Add explicit TS assertions for nullable inputs." },
        { category: "composure", score: compScore, title: "Adaptability & Composure", positiveFeedback: "Accepted hints smoothly and refined the approach.", areasToImprove: "Maintain confidence on unconventional edge cases." },
      ],
    };
  };

  const handleWrapUpScreening = async () => {
    if (!confirm("Ready to conclude? This will run the AI grading engine.")) return;
    setIsEndingSession(true);
    setIsProcessing(true);

    if (session.id.startsWith("sim-session-")) {
      setTimeout(() => {
        onEvaluationCompleted(generateSimulatedEvaluation(session));
        setIsEndingSession(false);
        setIsProcessing(false);
      }, 1000);
      return;
    }

    try {
      await updateCodeOnServer(currentCode);
      const response = await apiFetch(`/api/interview/${session.id}/evaluate`, { method: "POST" });
      if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
        onEvaluationCompleted(await response.json());
      } else {
        onEvaluationCompleted(generateSimulatedEvaluation(session));
      }
    } catch {
      onEvaluationCompleted(generateSimulatedEvaluation(session));
    } finally {
      setIsEndingSession(false);
      setIsProcessing(false);
    }
  };

  const phaseLabels = {
    [InterviewPhase.INTRODUCTION]: "Clarifying Requirements",
    [InterviewPhase.CODING]: "Active Coding",
    [InterviewPhase.REFINEMENT]: "Edge Cases & Complexity",
    [InterviewPhase.WRAP_UP]: "Scaling & Wrap-up",
  };

  const phasePercent = {
    [InterviewPhase.INTRODUCTION]: 25,
    [InterviewPhase.CODING]: 50,
    [InterviewPhase.REFINEMENT]: 75,
    [InterviewPhase.WRAP_UP]: 100,
  };

  const phaseStep = {
    [InterviewPhase.INTRODUCTION]: 1,
    [InterviewPhase.CODING]: 2,
    [InterviewPhase.REFINEMENT]: 3,
    [InterviewPhase.WRAP_UP]: 4,
  };

  return (
    <div id="active-interview-room" className="h-screen flex flex-col overflow-hidden select-none" style={{ background: "#F5F5EF", color: "#1A1A2E" }}>

      {/* ── Topbar ── */}
      <header className="flex items-center justify-between px-5 py-3 shrink-0" style={{ background: "#fff", borderBottom: "1.5px solid #E8E8E2" }}>
        {/* Brand + candidate */}
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "#F0FDE4", color: "#3A6B00" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>
              {session.candidateName} · <span style={{ color: "#7C53E8" }}>{session.challengeTitle}</span>
            </p>
          </div>
        </div>

        {/* Phase progress — centre */}
        <div className="hidden md:flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4].map((step) => {
              const current = phaseStep[session.currentPhase];
              return (
                <div key={step} className="flex items-center gap-1">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all"
                    style={
                      step < current
                        ? { background: "#C8F04D", color: "#1A1A2E" }
                        : step === current
                        ? { background: "#1A1A2E", color: "#C8F04D" }
                        : { background: "#F0F0EA", color: "#C8C8C0" }
                    }
                  >
                    {step < current ? "✓" : step}
                  </div>
                  {step < 4 && <div className="w-8 h-0.5" style={{ background: step < current ? "#C8F04D" : "#E8E8E2" }} />}
                </div>
              );
            })}
          </div>
          <span className="text-[11px] font-semibold" style={{ color: "#7C53E8" }}>
            {phaseLabels[session.currentPhase]}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleRequestHint}
            disabled={isEndingSession}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            style={{ background: "#EDE9FF", color: "#7C53E8", border: "1.5px solid #D8D0F8" }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Hint
          </button>
          <button
            onClick={handleWrapUpScreening}
            disabled={isEndingSession}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-60"
            style={{ background: "#1A1A2E", color: "#C8F04D" }}
          >
            {isEndingSession ? "Evaluating…" : "Conclude"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ── Main workspace ── */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">

        {/* LEFT: Chat panel */}
        <div
          className="w-full lg:w-[380px] shrink-0 flex flex-col min-h-0"
          style={{ background: "#fff", borderRight: "1.5px solid #E8E8E2" }}
        >
          {/* Audio controls row */}
          <div className="px-4 py-3 flex items-center justify-between shrink-0" style={{ borderBottom: "1px solid #F0F0EA" }}>
            <div className="flex items-center gap-2">
              <button
                onClick={handleMicToggle}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition"
                style={isMicActive
                  ? { background: "#C8F04D", color: "#1A1A2E" }
                  : { background: "#F5F5EF", color: "#9394A0", border: "1.5px solid #E8E8E2" }}
                title={isMicActive ? "Stop mic" : "Start mic"}
              >
                {isMicActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>
              <button
                onClick={handleSpeakerToggle}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition"
                style={{ background: "#F5F5EF", color: "#9394A0", border: "1.5px solid #E8E8E2" }}
                title={isSpeakerMuted ? "Unmute speaker" : "Mute speaker"}
              >
                {isSpeakerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[11px] font-medium" style={{ color: "#9394A0" }}>
              <input
                type="checkbox"
                checked={geminiVoiceEnabled}
                onChange={(e) => setGeminiVoiceEnabled(e.target.checked)}
                className="rounded"
                style={{ accentColor: "#7C53E8" }}
              />
              Gemini Voice
            </label>
          </div>

          {/* Voice visualizer */}
          <div className="px-4 py-3 shrink-0" style={{ borderBottom: "1px solid #F0F0EA", background: "#FAFAF9" }}>
            <VoiceVisualizer state={voiceVisualState} />
          </div>

          {/* Chat transcript */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-3"
          >
            {session.chatHistory
              .filter(m => m.sender !== "system")
              .map((msg, i) => (
                <div
                  key={msg.id || i}
                  className={`flex gap-2.5 ${msg.sender === "candidate" ? "flex-row-reverse" : ""}`}
                >
                  {/* Avatar */}
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    style={msg.sender === "candidate"
                      ? { background: "#1A1A2E" }
                      : { background: "#EDE9FF" }}
                  >
                    {msg.sender === "candidate"
                      ? <User className="w-3.5 h-3.5" style={{ color: "#C8F04D" }} />
                      : <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2L20 9L12 22L4 9L12 2Z" stroke="#7C53E8" strokeWidth="2" strokeLinejoin="round"/><path d="M8.5 10L11 13L15.5 8" stroke="#7C53E8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>

                  {/* Bubble */}
                  <div
                    className="max-w-[78%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed select-text"
                    style={msg.sender === "candidate"
                      ? { background: "#1A1A2E", color: "#F5F5EF", borderBottomRightRadius: "4px" }
                      : { background: "#F5F5EF", color: "#1A1A2E", border: "1.5px solid #E8E8E2", borderBottomLeftRadius: "4px" }}
                  >
                    <p className="text-[10px] font-semibold mb-1 uppercase tracking-wider" style={{ color: msg.sender === "candidate" ? "#C8F04D" : "#9394A0" }}>
                      {msg.sender === "candidate" ? "You" : "Interviewer (AI)"}
                    </p>
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                </div>
              ))}

            {/* Processing indicator */}
            {isProcessing && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: "#EDE9FF" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2L20 9L12 22L4 9L12 2Z" stroke="#7C53E8" strokeWidth="2" strokeLinejoin="round"/><path d="M8.5 10L11 13L15.5 8" stroke="#7C53E8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <div className="px-3.5 py-2.5 rounded-2xl" style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2" }}>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map(d => (
                      <div
                        key={d}
                        className="w-2 h-2 rounded-full animate-bounce"
                        style={{ background: "#7C53E8", animationDelay: `${d * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Error banner */}
          {errorMessage && (
            <div className="mx-4 mb-2 px-3 py-2 rounded-xl flex items-center gap-2 text-xs" style={{ background: "#FFF1F2", border: "1px solid #FECDD3", color: "#9F1239" }}>
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1">{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="font-bold">✕</button>
            </div>
          )}

          {/* Text input bar */}
          <div className="p-4 shrink-0 flex gap-2" style={{ borderTop: "1.5px solid #E8E8E2" }}>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleManualSend()}
              placeholder={isMicActive ? "🎤 Listening…" : "Type your response…"}
              disabled={isEndingSession}
              className="flex-1 px-4 py-2.5 rounded-2xl text-sm outline-none transition"
              style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#7C53E8")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "#E8E8E2")}
            />
            <button
              onClick={handleManualSend}
              disabled={!inputText.trim() || isEndingSession}
              className="w-10 h-10 rounded-2xl flex items-center justify-center transition disabled:opacity-40"
              style={{ background: "#1A1A2E", color: "#C8F04D" }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* RIGHT: Code editor */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden" style={{ background: "#F5F5EF" }}>
          <CodeEditor
            code={currentCode}
            onChange={setCurrentCode}
            language={session.language}
            challengeTitle={session.challengeTitle}
            challengeDescription={session.challengeDescription || ""}
            starterCode={session.currentCode}
          />
        </div>
      </main>
    </div>
  );
}
