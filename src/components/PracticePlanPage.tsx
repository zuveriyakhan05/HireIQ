/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { BookOpen, Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp, Target } from "lucide-react";
import type { PracticePlan, InterviewSession } from "../types";

interface PracticePlanPageProps {
  currentUser: { name: string; email: string };
  sessions: InterviewSession[];
}

export default function PracticePlanPage({ currentUser, sessions }: PracticePlanPageProps) {
  const [targetRole, setTargetRole] = useState("");
  const [targetCompany, setTargetCompany] = useState("");
  const [timeline, setTimeline] = useState("4");
  const [isGenerating, setIsGenerating] = useState(false);
  const [plan, setPlan] = useState<PracticePlan | null>(null);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!targetRole.trim()) { setError("Please enter the target role."); return; }
    setIsGenerating(true); setError(null); setPlan(null);

    const completed = sessions.filter(s => s.status === "completed" && s.evaluation);
    const avgScore = completed.length
      ? completed.reduce((a, s) => a + (s.evaluation?.scores.overall ?? 0), 0) / completed.length
      : 0;

    try {
      const res = await fetch("/api/practice-plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole, targetCompany, timeline: Number(timeline), avgScore, sessionCount: completed.length }),
      });
      if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Backend unavailable");
      const data = await res.json();
      setPlan(data);
    } catch {
      setPlan(generateMockPlan(targetRole, targetCompany, Number(timeline), avgScore));
    } finally {
      setIsGenerating(false);
    }
  };

  const readinessColor = (score: number) =>
    score >= 80 ? "#3A6B00" : score >= 60 ? "#7C53E8" : score >= 40 ? "#92400E" : "#9F1239";

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Personalized Practice Plan</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>AI generates a week-by-week study roadmap tailored to your goals and current performance</p>
      </div>

      {!plan ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Target Role *</label>
              <input
                type="text"
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Target Company (optional)</label>
              <input
                type="text"
                value={targetCompany}
                onChange={e => setTargetCompany(e.target.value)}
                placeholder="e.g. Google, Stripe…"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Study Timeline: {timeline} weeks</label>
            <input
              type="range" min={2} max={12} step={2}
              value={timeline}
              onChange={e => setTimeline(e.target.value)}
              className="w-full accent-purple-600"
            />
            <div className="flex justify-between text-[10px]" style={{ color: "#9394A0" }}>
              {[2,4,6,8,10,12].map(w => <span key={w}>{w}w</span>)}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !targetRole.trim()}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm transition-all disabled:opacity-60"
            style={{ background: "#7C53E8", color: "#fff" }}
          >
            {isGenerating ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating Your Plan…</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Generate Practice Plan</>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-5 animate-fadeIn">
          {/* Plan header */}
          <div className="p-6 rounded-2xl" style={{ background: "#1A1A2E" }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest mb-2" style={{ color: "#8A8FA8" }}>Your Personalized Roadmap</p>
                <h2 className="text-xl font-black text-white">{targetRole}</h2>
                {targetCompany && <p className="text-sm mt-1" style={{ color: "#8A8FA8" }}>Target: {targetCompany}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs" style={{ color: "#8A8FA8" }}>Current Readiness</p>
                <p className="text-3xl font-black mt-1" style={{ color: "#C8F04D" }}>{plan.readinessScore}%</p>
                <p className="text-xs" style={{ color: readinessColor(plan.readinessScore) }}>
                  Ready by {plan.estimatedReadyDate}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {plan.priorityTopics.map(t => (
                <span key={t} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "rgba(200,240,77,0.15)", color: "#C8F04D" }}>{t}</span>
              ))}
            </div>
          </div>

          {/* Weekly goals */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#9394A0" }}>Weekly Breakdown</h3>
            {plan.weeklyGoals.map(week => (
              <div key={week.week} className="rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <button
                  className="w-full flex items-center justify-between p-5 text-left"
                  onClick={() => setExpandedWeek(expandedWeek === week.week ? null : week.week)}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: "#EDE9FF", color: "#7C53E8" }}>W{week.week}</span>
                    <div>
                      <p className="text-sm font-bold" style={{ color: "#1A1A2E" }}>{week.focus}</p>
                      <p className="text-xs" style={{ color: "#9394A0" }}>{week.tasks.length} tasks · ~{week.estimatedHours}h</p>
                    </div>
                  </div>
                  {expandedWeek === week.week ? <ChevronUp className="w-4 h-4" style={{ color: "#9394A0" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "#9394A0" }} />}
                </button>

                {expandedWeek === week.week && (
                  <div className="px-5 pb-5 animate-fadeIn" style={{ borderTop: "1px solid #F0F0EA" }}>
                    <ul className="space-y-2 pt-4">
                      {week.tasks.map((task, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm" style={{ color: "#5C5F72" }}>
                          <Target className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#7C53E8" }} />
                          {task}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button onClick={() => setPlan(null)} className="w-full text-sm font-semibold py-3 rounded-2xl" style={{ background: "#F5F5EF", color: "#5C5F72", border: "1.5px solid #E8E8E2" }}>
            Generate New Plan
          </button>
        </div>
      )}
    </div>
  );
}

function generateMockPlan(role: string, company: string, weeks: number, avgScore: number): PracticePlan {
  const readiness = Math.min(85, Math.round(avgScore * 10 + (avgScore > 0 ? 10 : 0)));
  const readyWeeks = weeks + Math.max(0, Math.floor((70 - readiness) / 10));
  const readyDate = new Date();
  readyDate.setDate(readyDate.getDate() + readyWeeks * 7);

  const allGoals = [
    { week: 1, focus: "Foundation & Data Structures Review", estimatedHours: 8, tasks: ["Complete 10 Easy LeetCode problems on arrays and strings", "Review Big-O notation and complexity analysis", "Read about hash maps, stacks, and queues", "Complete 2 practice coding interviews (Easy difficulty)"] },
    { week: 2, focus: "Algorithm Patterns", estimatedHours: 10, tasks: ["Study sliding window and two-pointer techniques", "Complete 8 Medium LeetCode problems", "Practice explaining solutions out loud", "Study binary search applications"] },
    { week: 3, focus: "Trees, Graphs & Dynamic Programming", estimatedHours: 12, tasks: ["Complete tree traversal problems (BFS, DFS)", "Study graph algorithms (Dijkstra, topological sort)", "Introduction to DP — memoization vs tabulation", "Complete 2 Medium interview simulations"] },
    { week: 4, focus: "System Design Fundamentals", estimatedHours: 10, tasks: ["Study URL shortener system design", "Learn about caching (Redis, CDN, browser cache)", "Understand load balancing and horizontal scaling", "Practice 1 system design mock interview"] },
    { week: 5, focus: "Behavioral Interview Preparation", estimatedHours: 7, tasks: ["Write 5 STAR-method stories for key experiences", "Practice 'Tell me about yourself' elevator pitch", "Prepare answers for conflict/teamwork questions", "Complete 1 behavioral mock interview"] },
    { week: 6, focus: "Advanced Topics & Company-Specific Prep", estimatedHours: 10, tasks: [`Research ${company || role + " companies"}'s engineering blog and tech stack`, "Study distributed systems concepts", "Complete 5 Hard LeetCode problems", "Complete 2 full mock interviews under time pressure"] },
  ];

  return {
    id: `plan-${Date.now()}`,
    userId: "",
    generatedAt: new Date().toISOString(),
    targetRole: role,
    targetCompany: company || undefined,
    weeklyGoals: allGoals.slice(0, weeks),
    priorityTopics: ["Data Structures", "Algorithm Design", "System Design", "Behavioral", ...(company ? [company + " Culture"] : [])],
    recommendedChallenges: ["Reverse a Linked List", "LRU Cache", "Merge Intervals", "Implement Debounce"],
    readinessScore: readiness,
    estimatedReadyDate: readyDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
  };
}
