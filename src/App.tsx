/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Sparkles, Terminal, Users, LogOut } from "lucide-react";
import Logo from "./components/Logo";
import { CodingChallenge, InterviewSession, InterviewPhase, User } from "./types";
import RecruiterDashboard from "./components/RecruiterDashboard";
import InterviewRoom from "./components/InterviewRoom";
import EvaluationReport from "./components/EvaluationReport";
import TemplateModal from "./components/TemplateModal";
import AuthPage from "./components/AuthPage";

type ActiveView = "AUTH" | "LANDING" | "DASHBOARD" | "INTERVIEW" | "EVALUATION";

export default function App() {
  const [view, setView] = useState<ActiveView>("AUTH");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [challenges, setChallenges] = useState<CodingChallenge[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("auth_token");
    if (!storedToken) {
      setView("AUTH");
      return;
    }

    // Local (offline) tokens are prefixed with "local." and self-contained
    if (storedToken.startsWith("local.")) {
      try {
        const payload = JSON.parse(atob(storedToken.slice(6)));
        if (Date.now() > payload.exp) throw new Error("expired");
        const users: Array<{ id: string; passwordHash: string; [k: string]: unknown }> =
          JSON.parse(localStorage.getItem("local_users") ?? "[]");
        const stored = users.find((u) => u.id === payload.id);
        if (!stored) throw new Error("not found");
        const { passwordHash: _ph, ...publicUser } = stored;
        setCurrentUser(publicUser as unknown as User);
        setAuthToken(storedToken);
        setView("LANDING");
      } catch {
        localStorage.removeItem("auth_token");
        setView("AUTH");
      }
      return;
    }

    // Server-issued token — validate against the backend
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((r) => (r.ok && !r.headers.get("content-type")?.includes("text/html") ? r.json() : Promise.reject()))
      .then((data) => {
        setCurrentUser(data.user);
        setAuthToken(storedToken);
        setView("LANDING");
      })
      .catch(() => {
        localStorage.removeItem("auth_token");
        setView("AUTH");
      });
  }, []);

  const handleAuthSuccess = (user: User, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    setView("LANDING");
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    setCurrentUser(null);
    setAuthToken(null);
    setView("AUTH");
  };

  // Fetch initial templates and session logs
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const tRes = await fetch("/api/templates");
      
      // Fallback if the endpoint is offline or returning HTML (e.g., on Vercel static deployments)
      if (!tRes.ok || tRes.headers.get("content-type")?.includes("text/html")) {
        console.warn("Backend API is returning HTML (likely static deployment like Vercel). Falling back to offline client-side template.");
        const fallbackChallenges: CodingChallenge[] = [
          {
            id: "challenge-1",
            title: "Reverse a Linked List",
            description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
            starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
            solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
            language: "typescript",
            difficulty: "Medium",
            role: "Backend Engineer",
            expectedComplexity: { time: "O(n)", space: "O(1)" },
            hints: ["Use three pointers: prev, curr, and next."]
          }
        ];
        setChallenges(fallbackChallenges);
        setSessions([]);
        return { templates: fallbackChallenges, sessionsData: [] };
      }

      const templates = await tRes.json();
      setChallenges(templates);

      const sRes = await fetch("/api/sessions");
      let sessionsData = [];
      if (sRes.ok && !sRes.headers.get("content-type")?.includes("text/html")) {
        sessionsData = await sRes.json();
      }
      setSessions(sessionsData);
      return { templates, sessionsData };
    } catch (err) {
      console.error("Failed to load initial recruiter data (falling back to offline mock mode):", err);
      const fallbackChallenges: CodingChallenge[] = [
        {
          id: "challenge-1",
          title: "Reverse a Linked List",
          description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
          starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
          solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
          language: "typescript",
          difficulty: "Medium",
          role: "Backend Engineer",
          expectedComplexity: { time: "O(n)", space: "O(1)" },
          hints: ["Use three pointers: prev, curr, and next."]
        }
      ];
      setChallenges(fallbackChallenges);
      setSessions([]);
      return { templates: fallbackChallenges, sessionsData: [] };
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) fetchData();
  }, [currentUser]);

  const startSimulatedSession = (challengeId: string, name: string, email: string) => {
    const selectedChallenge = challenges.find(c => c.id === challengeId) || challenges[0] || {
      id: "challenge-1",
      title: "Reverse a Linked List",
      description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
      starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
      solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
      language: "typescript",
      difficulty: "Medium",
      role: "Backend Engineer",
      expectedComplexity: { time: "O(n)", space: "O(1)" },
      hints: ["Use three pointers: prev, curr, and next."]
    };

    const simulatedSession: InterviewSession = {
      id: `sim-session-${Date.now()}`,
      candidateName: name,
      candidateEmail: email,
      challengeId: selectedChallenge.id,
      challengeTitle: selectedChallenge.title,
      challengeDescription: selectedChallenge.description,
      role: selectedChallenge.role,
      language: selectedChallenge.language,
      difficulty: selectedChallenge.difficulty,
      status: "ongoing",
      currentPhase: InterviewPhase.INTRODUCTION,
      chatHistory: [
        {
          id: "system-1",
          sender: "system",
          text: `Interview started in Live Client-Side Mock Simulator Mode. Candidate: ${name}, Challenge: ${selectedChallenge.title}`,
          timestamp: new Date().toLocaleTimeString(),
          phase: InterviewPhase.INTRODUCTION,
        },
        {
          id: "agent-1",
          sender: "agent",
          text: `Hello ${name}! Welcome to your technical interview for the ${selectedChallenge.role} position. Today, we'll be tackling "${selectedChallenge.title}".\n\nTo begin, please read the problem description on the right. Before jumping straight into the code, could you briefly explain your understanding of the requirements and describe your initial high-level approach? Feel free to ask any clarifying questions about edge cases as well!`,
          timestamp: new Date().toLocaleTimeString(),
          phase: InterviewPhase.INTRODUCTION,
        }
      ],
      codeHistory: [
        {
          code: selectedChallenge.starterCode,
          timestamp: new Date().toISOString(),
          phase: InterviewPhase.INTRODUCTION,
        }
      ],
      currentCode: selectedChallenge.starterCode,
      startedAt: new Date().toISOString(),
    };

    setActiveSession(simulatedSession);
    setSessions(prev => {
      if (prev.some(s => s.id === simulatedSession.id)) return prev;
      return [simulatedSession, ...prev];
    });
    setView("INTERVIEW");
  };

  const handleAddChallenge = (newChallenge: CodingChallenge) => {
    setChallenges(prev => {
      if (prev.some(c => c.id === newChallenge.id)) return prev;
      return [...prev, newChallenge];
    });
  };

  const handleStartSession = async (challengeId: string, name: string, email: string) => {
    try {
      const response = await fetch("/api/sessions/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateName: name, candidateEmail: email, challengeId }),
      });
      if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
        const newSession = await response.json();
        setActiveSession(newSession);
        setView("INTERVIEW");
        // Refetch sessions logs
        fetchData();
      } else {
        console.warn("Backend starting failed or returned HTML. Seamlessly launching high-fidelity Client-Side Mock Simulator Room...");
        startSimulatedSession(challengeId, name, email);
      }
    } catch (err) {
      console.warn("Backend starting threw an error. Seamlessly launching high-fidelity Client-Side Mock Simulator Room...", err);
      startSimulatedSession(challengeId, name, email);
    }
  };

  const handleSaveTemplate = async (newChallenge: Omit<CodingChallenge, "id">) => {
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newChallenge),
      });
      if (response.ok) {
        // Refresh challenges bank
        fetchData();
      }
    } catch (err) {
      console.error("Failed to store challenge template:", err);
    }
  };

  const handleViewEvaluation = (session: InterviewSession) => {
    setActiveSession(session);
    if (session.status === "completed") {
      setView("EVALUATION");
    } else {
      setView("INTERVIEW");
    }
  };

  const handleEvaluationCompleted = (evaluationResult: any) => {
    if (activeSession) {
      const updated = {
        ...activeSession,
        status: "completed" as const,
        evaluation: evaluationResult,
      };
      setActiveSession(updated);
      setView("EVALUATION");
      fetchData(); // Refetch logs
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: "#F5F5EF", color: "#1A1A2E" }}>

      {/* 0. Auth gate */}
      {view === "AUTH" && <AuthPage onAuthSuccess={handleAuthSuccess} />}

      {/* 1. Landing Portal */}
      {view === "LANDING" && (
        <div className="min-h-screen flex flex-col" style={{ background: "#F5F5EF" }}>
          {/* Topbar */}
          <header className="flex items-center justify-between px-6 md:px-10 py-4 border-b" style={{ borderColor: "#E8E8E2", background: "#fff" }}>
            <Logo size={34} />
            <div className="flex items-center gap-3">
              {currentUser && (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium" style={{ background: "#F5F5EF", color: "#5C5F72" }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: "#C8F04D" }} />
                  {currentUser.name}
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold capitalize" style={{ background: currentUser.role === "recruiter" ? "#EDE9FF" : "#F0FDE4", color: currentUser.role === "recruiter" ? "#7C53E8" : "#3A6B00" }}>
                    {currentUser.role}
                  </span>
                </div>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                style={{ border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </header>

          {/* Hero */}
          <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-6" style={{ background: "#EDE9FF", color: "#7C53E8" }}>
              <Sparkles className="w-3.5 h-3.5" />
              Next-Gen Recruitment Technology
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-4" style={{ color: "#1A1A2E" }}>
              First-Round Screening,<br />
              <span style={{ color: "#7C53E8" }}>On Voice Autopilot.</span>
            </h1>
            <p className="text-sm md:text-base max-w-lg mx-auto leading-relaxed mb-10" style={{ color: "#5C5F72" }}>
              An AI-driven agent that conducts professional engineering interviews, validates code syntax, and scores candidate communication and logic.
            </p>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {currentUser?.role === "recruiter" && (
                <button
                  onClick={() => setView("DASHBOARD")}
                  className="flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm transition-all"
                  style={{ background: "#1A1A2E", color: "#C8F04D" }}
                >
                  <Users className="w-4 h-4" />
                  Recruiter Command Center
                </button>
              )}
              <button
                onClick={async () => {
                  let currentChallenges = challenges;
                  if (challenges.length === 0) {
                    const data = await fetchData();
                    if (data?.templates?.length) currentChallenges = data.templates;
                  }
                  const demoChallengeId = currentChallenges[0]?.id || "challenge-1";
                  handleStartSession(demoChallengeId, currentUser?.name || "Jane Doe", currentUser?.email || "jane.doe@sandbox.io");
                }}
                className="flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm transition-all"
                style={{ background: "#C8F04D", color: "#1A1A2E" }}
              >
                <Terminal className="w-4 h-4" />
                {currentUser?.role === "candidate" ? "Start Practice Interview" : "Launch Mock Candidate Room"}
              </button>
            </div>

            {currentUser?.role === "candidate" && (
              <p className="mt-4 text-xs" style={{ color: "#9394A0" }}>
                Practice at your own pace — no time limits in mock mode.
              </p>
            )}

            {/* Feature cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-14 max-w-3xl w-full text-left">
              {[
                { icon: "🎤", title: "Voice-Driven Q&A", desc: "Speech-to-text dialogue simulates real interviewer conversations." },
                { icon: "💻", title: "Interactive IDE", desc: "Write and run code in a live sandbox environment." },
                { icon: "🧠", title: "Dual AI Critique", desc: "Gemini scores algorithm complexity and communication clarity." },
              ].map((f) => (
                <div key={f.title} className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                  <div className="text-2xl mb-3">{f.icon}</div>
                  <h4 className="text-sm font-bold mb-1" style={{ color: "#1A1A2E" }}>{f.title}</h4>
                  <p className="text-xs leading-relaxed" style={{ color: "#9394A0" }}>{f.desc}</p>
                </div>
              ))}
            </div>
          </main>

          <footer className="text-center text-xs py-6" style={{ color: "#C8C8C0" }}>
            Crafted for the Google AI Studio Build Hackathon
          </footer>
        </div>
      )}

      {/* 2. Recruiter Dashboard — recruiter-only */}
      {view === "DASHBOARD" && currentUser?.role === "recruiter" && (
        <div className="animate-fadeIn" style={{ background: "#F5F5EF", minHeight: "100vh" }}>
          {/* Dashboard topbar */}
          <div className="flex items-center justify-between px-6 md:px-10 py-4 border-b" style={{ background: "#fff", borderColor: "#E8E8E2" }}>
            <div className="flex items-center gap-3">
              <Logo size={34} />
              <button
                onClick={() => setView("LANDING")}
                className="text-sm font-semibold transition"
                style={{ color: "#5C5F72" }}
              >
                ← Portal Home
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:block text-xs font-medium px-3 py-1.5 rounded-full" style={{ background: "#EDE9FF", color: "#7C53E8" }}>
                Recruiter Workspace
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition"
                style={{ border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          <RecruiterDashboard
            sessions={sessions}
            challenges={challenges}
            onStartSession={handleStartSession}
            onViewEvaluation={handleViewEvaluation}
            onOpenCreateTemplate={() => setIsCreateModalOpen(true)}
            onRefresh={fetchData}
            onAddChallenge={handleAddChallenge}
          />
        </div>
      )}

      {/* 3. Candidate Interview Screening Suite Room */}
      {view === "INTERVIEW" && activeSession && (
        <div className="animate-fadeIn">
          <InterviewRoom
            session={activeSession}
            onSessionUpdated={(updated) => {
              setActiveSession(updated);
            }}
            onEvaluationCompleted={handleEvaluationCompleted}
            onExit={() => setView("DASHBOARD")}
          />
        </div>
      )}

      {/* 4. Complete Report Card score View */}
      {view === "EVALUATION" && activeSession && activeSession.evaluation && (
        <div className="animate-fadeIn" style={{ background: "#F5F5EF", minHeight: "100vh" }}>
          {/* Evaluation topbar */}
          <div className="flex items-center justify-between px-6 md:px-10 py-4 border-b" style={{ background: "#fff", borderColor: "#E8E8E2" }}>
            <div className="flex items-center gap-3">
              <Logo size={34} />
              <button
                onClick={() => setView(currentUser?.role === "recruiter" ? "DASHBOARD" : "LANDING")}
                className="text-sm font-semibold transition"
                style={{ color: "#5C5F72" }}
              >
                ← {currentUser?.role === "recruiter" ? "Back to Dashboard" : "Back to Home"}
              </button>
            </div>
            <span className="text-xs font-medium px-3 py-1.5 rounded-full" style={{ background: "#F0FDE4", color: "#3A6B00" }}>
              Candidate Scorecard
            </span>
          </div>

          <EvaluationReport
            evaluation={activeSession.evaluation}
            session={activeSession}
            onBack={() => setView(currentUser?.role === "recruiter" ? "DASHBOARD" : "LANDING")}
          />
        </div>
      )}

      {/* Template creation modal overlay */}
      {isCreateModalOpen && (
        <TemplateModal
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}
