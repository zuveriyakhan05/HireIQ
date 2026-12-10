/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from "react";
import { Plus, ListFilter, Download, Copy, Check, ExternalLink, Calendar, User, Code, FileCode, Server, Database, Info, RefreshCw } from "lucide-react";
import { CodingChallenge, InterviewSession } from "../types";
import { apiFetch } from "../api";

interface RecruiterDashboardProps {
  sessions: InterviewSession[];
  challenges: CodingChallenge[];
  onStartSession: (challengeId: string, name: string, email: string) => void;
  onViewEvaluation: (session: InterviewSession) => void;
  onOpenCreateTemplate: () => void;
  onRefresh: () => void;
  onAddChallenge?: (challenge: CodingChallenge) => void;
}

export default function RecruiterDashboard({
  sessions,
  challenges,
  onStartSession,
  onViewEvaluation,
  onOpenCreateTemplate,
  onRefresh,
  onAddChallenge,
}: RecruiterDashboardProps) {
  // New Candidate Form State
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [selectedChallengeId, setSelectedChallengeId] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isGeneratingChallenge, setIsGeneratingChallenge] = useState(false);

  // Tab State for Export Source code Explorer
  const [activeSourceFile, setActiveSourceFile] = useState<string>("server.ts");
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  // Filter state for logs
  const [filterDifficulty, setFilterDifficulty] = useState<string>("All");

  const averageOverallScore = sessions.length
    ? (
        sessions.reduce((acc, s) => acc + (s.evaluation?.scores.overall || 0), 0) /
        sessions.filter(s => s.evaluation).length || 0
      ).toFixed(1)
    : "N/A";

  const totalHires = sessions.filter(
    s => s.evaluation?.verdict === "Strong Hire" || s.evaluation?.verdict === "Hire"
  ).length;

  const handleStartInterview = async (e: FormEvent) => {
    e.preventDefault();
    if (!candidateName || !candidateEmail || !selectedChallengeId) {
      alert("Please fill in candidate details and select a challenge template or Custom AI Topic.");
      return;
    }

    let challengeIdToUse = selectedChallengeId;

    if (selectedChallengeId === "custom-ai") {
      if (!customTopic.trim()) {
        alert("Please enter a custom interview topic or coding challenge concept.");
        return;
      }

      setIsGeneratingChallenge(true);
      try {
        const response = await apiFetch("/api/templates/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: customTopic, language: "typescript" }),
        });

        if (!response.ok) {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("text/html")) {
            throw new Error("Full-stack backend is offline (Vercel static deploy detected).");
          }
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || "Generation request failed.");
        }

        const newTemplate = await response.json();
        challengeIdToUse = newTemplate.id;
        
        // Refresh templates parent state so the dashboard has it
        onRefresh();
      } catch (err: any) {
        console.warn(`Could not generate custom AI challenge from server: ${err.message || err}. Falling back to dynamic client-side template!`);
        
        // Generate dynamic local template based on customTopic
        const cleanTopic = customTopic.trim().replace(/[^a-zA-Z0-9 ]/g, "") || "Dynamic Algorithmic Challenge";
        const camelTopic = cleanTopic.split(" ").map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join("");
        
        const fallbackTemplate: CodingChallenge = {
          id: `custom-challenge-${Date.now()}`,
          title: `Implement ${cleanTopic}`,
          description: `Write a robust and efficient implementation for "${cleanTopic}". Make sure to optimize for performance, describe your complexity expectations, and handle all common edge conditions.\n\nExample:\nInput: data = ...\nOutput: ...`,
          starterCode: `function ${camelTopic || "solveChallenge"}(input: any): any {\n  // Write your custom solution here\n  return null;\n}`,
          solutionTemplate: `function ${camelTopic || "solveChallenge"}(input) {\n  // Solution template\n  return input;\n}`,
          language: "typescript",
          difficulty: "Medium",
          role: "Software Engineer",
          expectedComplexity: { time: "O(n)", space: "O(n)" },
          hints: [
            `Analyze the core requirements for ${cleanTopic}.`,
            "Check for boundary conditions and optimize memory footprints."
          ]
        };

        if (onAddChallenge) {
          onAddChallenge(fallbackTemplate);
        }
        challengeIdToUse = fallbackTemplate.id;
      } finally {
        setIsGeneratingChallenge(false);
      }
    }

    onStartSession(challengeIdToUse, candidateName, candidateEmail);
    // Reset form
    setCandidateName("");
    setCandidateEmail("");
    setSelectedChallengeId("");
    setCustomTopic("");
    setIsCreatingSession(false);
  };

  const handleDownloadSourceBundle = async () => {
    setDownloading(true);
    try {
      const res = await apiFetch("/api/download-source");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "technical-interview-agent-source.json");
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      alert("Failed to download project files: " + err);
    } finally {
      setDownloading(false);
    }
  };

  // Pre-rendered source file codes for candidate direct copy explorer
  const sourceFileContents: Record<string, { desc: string; icon: any; code: string }> = {
    "server.ts": {
      desc: "Express server implementing Vite middleware, seeding data, and handling structured Gemini APIs.",
      icon: Server,
      code: `// Express server for safe server-side Gemini integrations\nimport express from "express";\nimport { GoogleGenAI, Type } from "@google/genai";\n\nconst app = express();\nconst PORT = 3000;\n\n// Initialize Gemini Client safely\nconst ai = new GoogleGenAI({\n  apiKey: process.env.GEMINI_API_KEY,\n  httpOptions: { headers: { "User-Agent": "aistudio-build" } }\n});\n\n// Conversational Screening route proxy\napp.post("/api/interview/converse", async (req, res) => {\n  const { sessionId, candidateSpeech, currentCode } = req.body;\n  // Sends context + conversation timeline to gemini-3.5-flash...\n});`
    },
    "src/types.ts": {
      desc: "Comprehensive TS definitions tracking screening phases, scores, report cards, and histories.",
      icon: Database,
      code: `export enum InterviewPhase {\n  INTRODUCTION = "INTRODUCTION",\n  CODING = "CODING",\n  REFINEMENT = "REFINEMENT",\n  WRAP_UP = "WRAP_UP"\n}\n\nexport interface PerformanceScores {\n  overall: number;\n  problemSolving: number;\n  communication: number;\n  codeQuality: number;\n  composure: number;\n}`
    },
    "package.json": {
      desc: "Vite build pipeline, TSX scripts, and Node.js dependencies configuration.",
      icon: FileCode,
      code: `{\n  "scripts": {\n    "dev": "tsx server.ts",\n    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",\n    "start": "node dist/server.cjs"\n  },\n  "dependencies": {\n    "@google/genai": "^2.4.0",\n    "express": "^4.21.2",\n    "react": "^19.0.1",\n    "react-dom": "^19.0.1"\n  },\n  "devDependencies": {\n    "@types/react": "^19.2.17",\n    "@types/react-dom": "^19.2.3",\n    "typescript": "~5.8.2"\n  }\n}`
    }
  };

  const handleCopySourceCode = (fileName: string) => {
    navigator.clipboard.writeText(sourceFileContents[fileName].code);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const filteredSessions = sessions.filter(
    s => filterDifficulty === "All" || s.difficulty === filterDifficulty
  );

  // Difficulty color helper
  const diffColor = (d: string) =>
    d === "Easy"
      ? { bg: "#F0FDE4", color: "#3A6B00", border: "#BBF7D0" }
      : d === "Medium"
      ? { bg: "#FFFBEB", color: "#92400E", border: "#FDE68A" }
      : { bg: "#FFF1F2", color: "#9F1239", border: "#FECDD3" };

  return (
    <div id="recruiter-dashboard-view" className="min-h-screen p-6 md:p-10 max-w-6xl mx-auto space-y-8" style={{ color: "#1A1A2E" }}>

      {/* Welcome strip */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Recruiter Dashboard</h1>
          <p className="text-sm mt-0.5" style={{ color: "#9394A0" }}>Manage candidates, track sessions, run AI screenings.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition"
            style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync
          </button>
          <button
            onClick={() => setIsCreatingSession(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition"
            style={{ background: "#1A1A2E", color: "#C8F04D" }}
          >
            <Plus className="w-4 h-4" />
            Screen Candidate
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Sessions", value: sessions.length, sub: "All screenings", accent: "#1A1A2E" },
          { label: "Avg Score", value: `${averageOverallScore}/10`, sub: "Graded evaluations", accent: "#7C53E8" },
          { label: "Hire Decisions", value: totalHires, sub: "Strong Hire + Hire", accent: "#3A6B00" },
          { label: "Challenges", value: challenges.length, sub: "Active templates", accent: "#92400E" },
        ].map((s) => (
          <div key={s.label} className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <p className="text-xs font-medium mb-1" style={{ color: "#9394A0" }}>{s.label}</p>
            <p className="text-2xl font-black" style={{ color: s.accent }}>{s.value}</p>
            <p className="text-[11px] mt-1" style={{ color: "#C8C8C0" }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Screen Candidate Modal */}
      {isCreatingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(26,26,46,0.6)", backdropFilter: "blur(6px)" }}>
          <div className="w-full max-w-md rounded-3xl p-7 space-y-5 shadow-2xl" style={{ background: "#fff" }}>
            <div>
              <h3 className="text-lg font-bold" style={{ color: "#1A1A2E" }}>New Screening Session</h3>
              <p className="text-xs mt-1" style={{ color: "#9394A0" }}>Enter candidate details and pick a challenge template.</p>
            </div>

            <form onSubmit={handleStartInterview} className="space-y-4">
              {[
                { label: "Candidate Name", type: "text", val: candidateName, set: setCandidateName, ph: "Sarah Connor" },
                { label: "Candidate Email", type: "email", val: candidateEmail, set: setCandidateEmail, ph: "sarah@example.com" },
              ].map((f) => (
                <div key={f.label}>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: "#5C5F72" }}>{f.label} *</label>
                  <input
                    type={f.type}
                    required
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    placeholder={f.ph}
                    className="w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "#7C53E8")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "#E8E8E2")}
                  />
                </div>
              ))}

              <div>
                <label className="text-xs font-semibold block mb-1.5" style={{ color: "#5C5F72" }}>Challenge Template *</label>
                <select
                  required
                  disabled={isGeneratingChallenge}
                  value={selectedChallengeId}
                  onChange={(e) => setSelectedChallengeId(e.target.value)}
                  className="w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                >
                  <option value="">— Choose template —</option>
                  <option value="custom-ai">✨ Custom AI Topic…</option>
                  {challenges.map(c => (
                    <option key={c.id} value={c.id}>{c.title} ({c.role} · {c.difficulty})</option>
                  ))}
                </select>
              </div>

              {selectedChallengeId === "custom-ai" && (
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: "#5C5F72" }}>Custom Topic *</label>
                  <input
                    type="text"
                    required
                    disabled={isGeneratingChallenge}
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. React hooks, SQL optimisation, DFS…"
                    className="w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                  />
                  <p className="text-[11px] mt-1.5" style={{ color: "#9394A0" }}>Gemini will generate a tailored challenge on the fly.</p>
                </div>
              )}

              {isGeneratingChallenge && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-medium" style={{ background: "#EDE9FF", color: "#7C53E8" }}>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Generating AI challenge for "{customTopic}"…
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isGeneratingChallenge}
                  onClick={() => setIsCreatingSession(false)}
                  className="px-4 py-2.5 rounded-2xl text-sm font-semibold transition"
                  style={{ border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingChallenge}
                  className="px-5 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 transition disabled:opacity-60"
                  style={{ background: "#1A1A2E", color: "#C8F04D" }}
                >
                  {isGeneratingChallenge ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" />Generating…</> : "Start Room →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Session Logs — 2/3 */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: "#1A1A2E" }}>
              <Calendar className="w-4 h-4" style={{ color: "#7C53E8" }} />
              Screening Sessions
            </h3>
            <div className="flex items-center gap-2">
              <ListFilter className="w-3.5 h-3.5" style={{ color: "#9394A0" }} />
              <select
                value={filterDifficulty}
                onChange={(e) => setFilterDifficulty(e.target.value)}
                className="rounded-xl px-2.5 py-1 text-xs font-semibold outline-none"
                style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
              >
                {["All","Easy","Medium","Hard"].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            {filteredSessions.length === 0 ? (
              <div className="py-14 text-center text-sm" style={{ color: "#C8C8C0" }}>
                No screenings logged yet. Screen a new candidate to begin.
              </div>
            ) : (
              <div>
                {filteredSessions.map((session, idx) => (
                  <div
                    key={session.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                    style={{ borderBottom: idx < filteredSessions.length - 1 ? "1px solid #F0F0EA" : "none" }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm" style={{ color: "#1A1A2E" }}>
                          {session.candidateName}
                        </span>
                        <span className="text-xs" style={{ color: "#9394A0" }}>{session.candidateEmail}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: "#F5F5EF", color: "#5C5F72" }}>{session.role}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: "#F5F5EF", color: "#5C5F72" }}>{session.challengeTitle}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase" style={diffColor(session.difficulty)}>{session.difficulty}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {session.status === "completed" ? (
                        <>
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ background: "#F0FDE4", color: "#3A6B00" }}>AI Graded</span>
                          {session.evaluation && (
                            <button
                              onClick={() => onViewEvaluation(session)}
                              className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl transition"
                              style={{ background: "#EDE9FF", color: "#7C53E8" }}
                            >
                              Score: {session.evaluation.scores.overall}/10
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold animate-pulse" style={{ color: "#D97706" }}>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#D97706" }} />
                            Live
                          </span>
                          <button
                            onClick={() => onViewEvaluation(session)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold transition"
                            style={{ background: "#1A1A2E", color: "#C8F04D" }}
                          >
                            Enter Room
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Challenge Bank — 1/3 */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: "#1A1A2E" }}>
              <Code className="w-4 h-4" style={{ color: "#7C53E8" }} />
              Challenge Bank
            </h3>
            <button
              onClick={onOpenCreateTemplate}
              className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl transition"
              style={{ background: "#EDE9FF", color: "#7C53E8" }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="space-y-3">
            {challenges.map(challenge => {
              const dc = diffColor(challenge.difficulty);
              return (
                <div key={challenge.id} className="p-4 rounded-2xl space-y-2" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-sm leading-tight" style={{ color: "#1A1A2E" }}>{challenge.title}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={dc}>{challenge.difficulty}</span>
                  </div>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: "#9394A0" }}>{challenge.description}</p>
                  <div className="flex justify-between text-[11px] pt-1.5" style={{ borderTop: "1px solid #F0F0EA", color: "#C8C8C0" }}>
                    <span>{challenge.role}</span>
                    <span className="uppercase font-mono">{challenge.language}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Export / Source section */}
      <section className="rounded-2xl p-6 space-y-5" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: "#1A1A2E" }}>
              <Download className="w-4 h-4" style={{ color: "#7C53E8" }} />
              Source Code Export
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>Download the full Express + Vite screening engine.</p>
          </div>
          <button
            onClick={handleDownloadSourceBundle}
            disabled={downloading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition"
            style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? "Assembling…" : "Download Source (JSON)"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold mb-2" style={{ color: "#9394A0" }}>Quick Code Viewer</p>
            {Object.keys(sourceFileContents).map(fileName => {
              const Icon = sourceFileContents[fileName].icon;
              return (
                <button
                  key={fileName}
                  onClick={() => setActiveSourceFile(fileName)}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center gap-2 font-mono transition"
                  style={
                    activeSourceFile === fileName
                      ? { background: "#EDE9FF", color: "#7C53E8", border: "1.5px solid #D8D0F8" }
                      : { background: "#F5F5EF", color: "#5C5F72", border: "1.5px solid transparent" }
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{fileName}</span>
                </button>
              );
            })}
            <div className="mt-3 p-3 rounded-xl text-[11px] leading-relaxed" style={{ background: "#F5F5EF", color: "#9394A0" }}>
              <Info className="w-3 h-3 inline mr-1" />
              Set <code className="font-mono">GEMINI_API_KEY</code> in <code className="font-mono">.env</code>, then run <code className="font-mono">npm run dev</code>.
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col rounded-2xl overflow-hidden h-[220px]" style={{ background: "#1A1A2E" }}>
            <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: "1px solid #2D2D46" }}>
              <span className="text-[11px] font-mono" style={{ color: "#C8F04D" }}>{activeSourceFile}</span>
              <button
                onClick={() => handleCopySourceCode(activeSourceFile)}
                className="flex items-center gap-1 text-[11px] font-semibold transition"
                style={{ color: copiedFile === activeSourceFile ? "#C8F04D" : "#8A8FA8" }}
              >
                {copiedFile === activeSourceFile ? <><Check className="w-3.5 h-3.5" />Copied!</> : <><Copy className="w-3.5 h-3.5" />Copy</>}
              </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto font-mono text-[11px] leading-relaxed whitespace-pre" style={{ color: "#8A8FA8" }}>
              {sourceFileContents[activeSourceFile].code}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
