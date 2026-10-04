/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

import Logo from "./components/Logo";
import AppLayout from "./components/AppLayout";
import AuthPage from "./components/AuthPage";

// Existing core components
import RecruiterDashboard from "./components/RecruiterDashboard";
import InterviewRoom from "./components/InterviewRoom";
import EvaluationReport from "./components/EvaluationReport";
import TemplateModal from "./components/TemplateModal";

// New career coach components
import CandidateDashboard from "./components/CandidateDashboard";
import ResumeAnalyzer from "./components/ResumeAnalyzer";
import JobDescriptionAnalyzer from "./components/JobDescriptionAnalyzer";
import ResumeJDMatch from "./components/ResumeJDMatch";
import PersonalizedInterviewGenerator from "./components/PersonalizedInterviewGenerator";
import InterviewAnalyticsDashboard from "./components/InterviewAnalyticsDashboard";
import WeaknessTracker from "./components/WeaknessTracker";
import InterviewHistory from "./components/InterviewHistory";
import AIReadinessScorePage from "./components/AIReadinessScore";
import PracticePlanPage from "./components/PracticePlanPage";
import CompanyRoleInterview from "./components/CompanyRoleInterview";
import AIInterviewReport from "./components/AIInterviewReport";

import { CodingChallenge, InterviewSession, InterviewPhase, User } from "./types";

// ─────────────────────────────────────────────────────────────
//  AppCore — rendered inside BrowserRouter
// ─────────────────────────────────────────────────────────────
function AppCore() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [challenges, setChallenges] = useState<CodingChallenge[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // ── Restore session from localStorage on mount ──────────────
  useEffect(() => {
    const storedToken = localStorage.getItem("auth_token");
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    // Local (offline) tokens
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
      } catch {
        localStorage.removeItem("auth_token");
      } finally {
        setIsLoading(false);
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
      })
      .catch(() => {
        localStorage.removeItem("auth_token");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleAuthSuccess = (user: User, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    navigate(user.role === "recruiter" ? "/recruiter" : "/dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    setCurrentUser(null);
    setAuthToken(null);
    navigate("/auth");
  };

  // ── Data fetching ──────────────────────────────────────────
  const fetchData = async () => {
    setIsLoading(true);
    const fallback: CodingChallenge[] = [{
      id: "challenge-1",
      title: "Reverse a Linked List",
      description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
      starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
      solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
      language: "typescript",
      difficulty: "Medium",
      role: "Backend Engineer",
      expectedComplexity: { time: "O(n)", space: "O(1)" },
      hints: ["Use three pointers: prev, curr, and next."],
    }];

    try {
      const tRes = await fetch("/api/templates");
      if (!tRes.ok || tRes.headers.get("content-type")?.includes("text/html")) {
        setChallenges(fallback);
        setSessions([]);
        return { templates: fallback, sessionsData: [] };
      }

      const templates = await tRes.json();
      setChallenges(templates);

      const sRes = await fetch("/api/sessions");
      let sessionsData: InterviewSession[] = [];
      if (sRes.ok && !sRes.headers.get("content-type")?.includes("text/html")) {
        sessionsData = await sRes.json();
      }
      setSessions(sessionsData);
      return { templates, sessionsData };
    } catch {
      setChallenges(fallback);
      setSessions([]);
      return { templates: fallback, sessionsData: [] };
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) fetchData();
  }, [currentUser]);

  // ── Session management ────────────────────────────────────
  const startSimulatedSession = (challengeId: string, name: string, email: string) => {
    const selected = challenges.find(c => c.id === challengeId) || challenges[0] || {
      id: "challenge-1", title: "Reverse a Linked List",
      description: "Reverse a singly linked list.", starterCode: "function reverseList(head) { return null; }",
      solutionTemplate: "", language: "typescript" as const, difficulty: "Medium" as const,
      role: "Backend Engineer", expectedComplexity: { time: "O(n)", space: "O(1)" }, hints: [],
    };

    const simSession: InterviewSession = {
      id: `sim-session-${Date.now()}`,
      candidateName: name, candidateEmail: email,
      challengeId: selected.id, challengeTitle: selected.title,
      challengeDescription: selected.description,
      role: selected.role, language: selected.language, difficulty: selected.difficulty,
      status: "ongoing", currentPhase: InterviewPhase.INTRODUCTION,
      chatHistory: [
        { id: "system-1", sender: "system", text: `Interview started. Candidate: ${name}, Challenge: ${selected.title}`, timestamp: new Date().toLocaleTimeString(), phase: InterviewPhase.INTRODUCTION },
        { id: "agent-1", sender: "agent", text: `Hello ${name}! Welcome to your technical interview for the ${selected.role} position. Today we'll tackle "${selected.title}".\n\nPlease read the problem description on the right. Before coding, briefly explain your understanding of the requirements and initial high-level approach. Feel free to ask clarifying questions!`, timestamp: new Date().toLocaleTimeString(), phase: InterviewPhase.INTRODUCTION },
      ],
      codeHistory: [{ code: selected.starterCode, timestamp: new Date().toISOString(), phase: InterviewPhase.INTRODUCTION }],
      currentCode: selected.starterCode,
      startedAt: new Date().toISOString(),
    };

    setActiveSession(simSession);
    setSessions(prev => prev.some(s => s.id === simSession.id) ? prev : [simSession, ...prev]);
    navigate("/interview");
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
        navigate("/interview");
        fetchData();
      } else {
        startSimulatedSession(challengeId, name, email);
      }
    } catch {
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
      if (response.ok) fetchData();
    } catch {}
  };

  const handleAddChallenge = (newChallenge: CodingChallenge) => {
    setChallenges(prev => prev.some(c => c.id === newChallenge.id) ? prev : [...prev, newChallenge]);
  };

  const handleViewEvaluation = (session: InterviewSession) => {
    setActiveSession(session);
    if (session.status === "completed") {
      navigate("/evaluation");
    } else {
      navigate("/interview");
    }
  };

  const handleEvaluationCompleted = (evaluationResult: any) => {
    if (activeSession) {
      const updated = { ...activeSession, status: "completed" as const, evaluation: evaluationResult };
      setActiveSession(updated);
      navigate("/evaluation");
      fetchData();
    }
  };

  // ── Loading state ─────────────────────────────────────────
  if (isLoading && !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F5F5EF" }}>
        <div className="flex flex-col items-center gap-4">
          <Logo size={40} />
          <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: "#C8F04D", borderTopColor: "transparent" }} />
        </div>
      </div>
    );
  }

  // ── Auth guard HOC ─────────────────────────────────────────
  const RequireAuth = ({ children }: { children: React.ReactNode }) => {
    if (!currentUser) return <Navigate to="/auth" replace />;
    return <>{children}</>;
  };

  const RequireSession = ({ children }: { children: React.ReactNode }) => {
    if (!activeSession) return <Navigate to={currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard"} replace />;
    return <>{children}</>;
  };

  return (
    <>
      <Routes>
        {/* Auth */}
        <Route
          path="/auth"
          element={
            currentUser
              ? <Navigate to={currentUser.role === "recruiter" ? "/recruiter" : "/dashboard"} replace />
              : <AuthPage onAuthSuccess={handleAuthSuccess} />
          }
        />

        {/* Interview room — full screen, no sidebar */}
        <Route
          path="/interview"
          element={
            <RequireAuth>
              <RequireSession>
                <div className="animate-fadeIn">
                  <InterviewRoom
                    session={activeSession!}
                    onSessionUpdated={setActiveSession}
                    onEvaluationCompleted={handleEvaluationCompleted}
                    onExit={() => navigate(currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard")}
                  />
                </div>
              </RequireSession>
            </RequireAuth>
          }
        />

        {/* Evaluation report — full screen, no sidebar */}
        <Route
          path="/evaluation"
          element={
            <RequireAuth>
              {activeSession?.evaluation ? (
                <div className="animate-fadeIn min-h-screen" style={{ background: "#F5F5EF" }}>
                  <div className="flex items-center justify-between px-6 md:px-10 py-4 border-b" style={{ background: "#fff", borderColor: "#E8E8E2" }}>
                    <div className="flex items-center gap-3">
                      <Logo size={34} />
                      <button
                        onClick={() => navigate(currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard")}
                        className="text-sm font-semibold"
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
                    onBack={() => navigate(currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard")}
                  />
                </div>
              ) : (
                <Navigate to={currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard"} replace />
              )}
            </RequireAuth>
          }
        />

        {/* ── Sidebar layout routes ── */}
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppLayout currentUser={currentUser!} onLogout={handleLogout}>
                <Routes>
                  {/* Recruiter command center */}
                  <Route
                    path="/recruiter"
                    element={
                      <div style={{ background: "#F5F5EF", minHeight: "100%" }}>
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
                    }
                  />

                  {/* Candidate home dashboard */}
                  <Route
                    path="/dashboard"
                    element={
                      <CandidateDashboard
                        currentUser={currentUser!}
                        sessions={sessions}
                      />
                    }
                  />

                  {/* ── Career coach modules ── */}
                  <Route path="/resume" element={<ResumeAnalyzer />} />
                  <Route path="/job-description" element={<JobDescriptionAnalyzer />} />
                  <Route path="/match" element={<ResumeJDMatch />} />
                  <Route path="/generate" element={<PersonalizedInterviewGenerator />} />

                  {/* Voice interview — reuse existing InterviewRoom flow */}
                  <Route
                    path="/voice-interview"
                    element={
                      <div className="p-6 md:p-8 max-w-3xl mx-auto">
                        <h1 className="text-2xl font-black mb-2" style={{ color: "#1A1A2E" }}>Voice Interview</h1>
                        <p className="text-sm mb-6" style={{ color: "#9394A0" }}>Start a voice-driven practice interview with the AI interviewer</p>
                        <button
                          onClick={async () => {
                            let currentChallenges = challenges;
                            if (challenges.length === 0) {
                              const data = await fetchData();
                              if (data?.templates?.length) currentChallenges = data.templates;
                            }
                            handleStartSession(currentChallenges[0]?.id || "challenge-1", currentUser?.name || "Candidate", currentUser?.email || "candidate@test.com");
                          }}
                          className="btn-lime px-8 py-4 text-sm font-bold rounded-2xl"
                        >
                          🎤 Start Voice Interview
                        </button>
                      </div>
                    }
                  />

                  {/* Coding interview — reuse existing InterviewRoom flow */}
                  <Route
                    path="/coding-interview"
                    element={
                      <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-5">
                        <h1 className="text-2xl font-black mb-2" style={{ color: "#1A1A2E" }}>Coding Interview</h1>
                        <p className="text-sm mb-4" style={{ color: "#9394A0" }}>Choose a coding challenge and start your interview session</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {challenges.map(c => (
                            <button
                              key={c.id}
                              onClick={() => handleStartSession(c.id, currentUser?.name || "Candidate", currentUser?.email || "candidate@test.com")}
                              className="p-5 rounded-2xl text-left transition-all hover:shadow-md"
                              style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}
                            >
                              <p className="text-sm font-bold mb-1" style={{ color: "#1A1A2E" }}>{c.title}</p>
                              <div className="flex items-center gap-2 text-xs" style={{ color: "#9394A0" }}>
                                <span>{c.role}</span>
                                <span>·</span>
                                <span style={{ color: c.difficulty === "Hard" ? "#9F1239" : c.difficulty === "Medium" ? "#92400E" : "#3A6B00" }}>{c.difficulty}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    }
                  />

                  <Route path="/analytics" element={<InterviewAnalyticsDashboard sessions={sessions} />} />
                  <Route path="/weaknesses" element={<WeaknessTracker sessions={sessions} />} />
                  <Route
                    path="/history"
                    element={<InterviewHistory sessions={sessions} onViewEvaluation={handleViewEvaluation} />}
                  />
                  <Route path="/readiness" element={<AIReadinessScorePage sessions={sessions} />} />
                  <Route path="/practice-plan" element={<PracticePlanPage currentUser={currentUser!} sessions={sessions} />} />
                  <Route path="/company-role" element={<CompanyRoleInterview />} />
                  <Route
                    path="/report"
                    element={
                      activeSession?.evaluation ? (
                        <AIInterviewReport
                          session={activeSession}
                          onBack={() => navigate(currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard")}
                        />
                      ) : (
                        <div className="p-8 text-center">
                          <p className="text-sm" style={{ color: "#9394A0" }}>No completed interview report available. Complete an interview first.</p>
                          <button onClick={() => navigate("/coding-interview")} className="btn-lime mt-4 px-5 py-2.5 text-sm rounded-xl">Start Interview</button>
                        </div>
                      )
                    }
                  />

                  {/* Catch-all: redirect to appropriate home */}
                  <Route path="*" element={<Navigate to={currentUser?.role === "recruiter" ? "/recruiter" : "/dashboard"} replace />} />
                </Routes>
              </AppLayout>
            </RequireAuth>
          }
        />

        {/* Root redirect */}
        <Route
          path="/"
          element={
            currentUser
              ? <Navigate to={currentUser.role === "recruiter" ? "/recruiter" : "/dashboard"} replace />
              : <Navigate to="/auth" replace />
          }
        />
      </Routes>

      {/* Template creation modal */}
      {isCreateModalOpen && (
        <TemplateModal
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleSaveTemplate}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────
//  Root App — wraps everything in BrowserRouter
// ─────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AppCore />
    </BrowserRouter>
  );
}
