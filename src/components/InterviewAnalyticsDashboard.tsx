/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from "react";
import { BarChart2, TrendingUp, Award, Target, Calendar } from "lucide-react";
import type { InterviewSession } from "../types";

interface InterviewAnalyticsDashboardProps {
  sessions: InterviewSession[];
}

export default function InterviewAnalyticsDashboard({ sessions }: InterviewAnalyticsDashboardProps) {
  const completed = sessions.filter(s => s.status === "completed" && s.evaluation);

  const stats = useMemo(() => {
    if (completed.length === 0) return null;
    const avgOverall = completed.reduce((a, s) => a + (s.evaluation?.scores.overall ?? 0), 0) / completed.length;
    const avgPS = completed.reduce((a, s) => a + (s.evaluation?.scores.problemSolving ?? 0), 0) / completed.length;
    const avgComm = completed.reduce((a, s) => a + (s.evaluation?.scores.communication ?? 0), 0) / completed.length;
    const avgCode = completed.reduce((a, s) => a + (s.evaluation?.scores.codeQuality ?? 0), 0) / completed.length;
    const avgComp = completed.reduce((a, s) => a + (s.evaluation?.scores.composure ?? 0), 0) / completed.length;
    const verdicts: Record<string, number> = {};
    completed.forEach(s => {
      const v = s.evaluation?.verdict ?? "Unknown";
      verdicts[v] = (verdicts[v] ?? 0) + 1;
    });
    const hires = (verdicts["Hire"] ?? 0) + (verdicts["Strong Hire"] ?? 0);
    return { avgOverall, avgPS, avgComm, avgCode, avgComp, verdicts, hires };
  }, [completed]);

  const scoreBarColor = (s: number) =>
    s >= 8 ? "#C8F04D" : s >= 6 ? "#7C53E8" : s >= 4 ? "#F59E0B" : "#EF4444";

  const verdictColor: Record<string, string> = {
    "Strong Hire":    "#3A6B00",
    "Hire":           "#7C53E8",
    "No Hire":        "#92400E",
    "Strong No Hire": "#9F1239",
  };

  const sortedSessions = [...completed].sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Interview Analytics</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>Track your performance trends and identify areas for improvement</p>
      </div>

      {completed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center" style={{ background: "#fff", borderRadius: "16px", border: "1.5px solid #E8E8E2" }}>
          <BarChart2 className="w-12 h-12 mb-4" style={{ color: "#E8E8E2" }} />
          <h3 className="font-bold mb-1" style={{ color: "#1A1A2E" }}>No completed interviews yet</h3>
          <p className="text-sm" style={{ color: "#9394A0" }}>Complete your first coding interview to see analytics here</p>
        </div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Avg Score",    value: stats ? `${stats.avgOverall.toFixed(1)}/10` : "N/A", icon: Target,    bg: "#EDE9FF", color: "#7C53E8" },
              { label: "Sessions",     value: completed.length.toString(),                          icon: Calendar,  bg: "#F0FDE4", color: "#3A6B00" },
              { label: "Hire Rate",    value: stats ? `${Math.round((stats.hires / completed.length) * 100)}%` : "0%", icon: Award, bg: "#FFFBEB", color: "#92400E" },
              { label: "Best Score",   value: completed.length ? `${Math.max(...completed.map(s => s.evaluation?.scores.overall ?? 0))}/10` : "N/A", icon: TrendingUp, bg: "#F5F3FF", color: "#6D28D9" },
            ].map(({ label, value, icon: Icon, bg, color }) => (
              <div key={label} className="p-4 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-2" style={{ background: bg }}>
                  <Icon className="w-4 h-4" style={{ color }} />
                </div>
                <p className="text-xl font-black" style={{ color: "#1A1A2E" }}>{value}</p>
                <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Score breakdown */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <h3 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#9394A0" }}>Average Score Breakdown</h3>
                {[
                  { label: "Problem Solving",  val: stats.avgPS },
                  { label: "Communication",    val: stats.avgComm },
                  { label: "Code Quality",     val: stats.avgCode },
                  { label: "Composure",        val: stats.avgComp },
                ].map(({ label, val }) => (
                  <div key={label} className="mb-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-semibold" style={{ color: "#1A1A2E" }}>{label}</span>
                      <span className="text-xs font-bold font-mono" style={{ color: "#5C5F72" }}>{val.toFixed(1)}/10</span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "#F0F0EA" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${val * 10}%`, background: scoreBarColor(val) }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Verdict breakdown */}
              <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <h3 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#9394A0" }}>Verdict Breakdown</h3>
                <div className="space-y-3">
                  {Object.entries(stats.verdicts).map(([verdict, count]) => (
                    <div key={verdict} className="flex items-center gap-3">
                      <span className="text-xs font-semibold w-28 shrink-0" style={{ color: verdictColor[verdict] ?? "#5C5F72" }}>{verdict}</span>
                      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "#F0F0EA" }}>
                        <div className="h-full rounded-full" style={{ width: `${(count / completed.length) * 100}%`, background: verdictColor[verdict] ?? "#9394A0" }} />
                      </div>
                      <span className="text-xs font-bold w-6 text-right" style={{ color: "#5C5F72" }}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Score over time (simple chart) */}
          {sortedSessions.length >= 2 && (
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#9394A0" }}>Score Progression</h3>
              <div className="flex items-end gap-2 h-24">
                {sortedSessions.map((s, i) => {
                  const score = s.evaluation?.scores.overall ?? 0;
                  return (
                    <div key={s.id} className="flex flex-col items-center gap-1 flex-1">
                      <span className="text-[10px] font-bold" style={{ color: scoreBarColor(score) }}>{score}</span>
                      <div
                        className="w-full rounded-t-lg transition-all"
                        style={{ height: `${score * 8}px`, background: i === sortedSessions.length - 1 ? "#C8F04D" : "#7C53E8", opacity: 0.8 }}
                      />
                      <span className="text-[9px] text-center truncate w-full" style={{ color: "#9394A0" }}>
                        {new Date(s.startedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs mt-2" style={{ color: "#9394A0" }}>
                {sortedSessions[sortedSessions.length - 1].evaluation!.scores.overall > sortedSessions[0].evaluation!.scores.overall
                  ? "📈 You're improving! Keep it up."
                  : "💡 Stay consistent and keep practicing."}
              </p>
            </div>
          )}

          {/* Session table */}
          <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h3 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#9394A0" }}>All Completed Sessions</h3>
            <div className="space-y-2">
              {completed.map(s => (
                <div key={s.id} className="flex items-center justify-between py-3 px-4 rounded-xl" style={{ background: "#F5F5EF" }}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: "#1A1A2E" }}>{s.challengeTitle}</p>
                    <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>{s.role} · {s.difficulty}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-4">
                    <span className="text-sm font-black" style={{ color: "#1A1A2E" }}>{s.evaluation?.scores.overall}/10</span>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: "#fff", color: verdictColor[s.evaluation?.verdict ?? ""] ?? "#5C5F72", border: "1px solid #E8E8E2" }}>
                      {s.evaluation?.verdict}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
