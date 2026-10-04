/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from "react";
import { AlertTriangle, CheckCircle, TrendingUp, RefreshCw } from "lucide-react";
import type { InterviewSession, WeaknessEntry } from "../types";

interface WeaknessTrackerProps {
  sessions: InterviewSession[];
}

export default function WeaknessTracker({ sessions }: WeaknessTrackerProps) {
  const completed = sessions.filter(s => s.status === "completed" && s.evaluation);

  const weaknesses: WeaknessEntry[] = useMemo(() => {
    if (completed.length === 0) return [];

    const catScores: Record<string, number[]> = {
      problem_solving: [],
      communication: [],
      code_quality: [],
      composure: [],
    };

    completed.forEach(s => {
      const e = s.evaluation!;
      catScores.problem_solving.push(e.scores.problemSolving);
      catScores.communication.push(e.scores.communication);
      catScores.code_quality.push(e.scores.codeQuality);
      catScores.composure.push(e.scores.composure);
    });

    const entries: WeaknessEntry[] = [];
    const labels: Record<string, string> = {
      problem_solving: "Problem Solving — Algorithmic thinking and edge case handling",
      communication: "Communication — Clear explanation of thought process",
      code_quality: "Code Quality — Clean, readable, well-structured code",
      composure: "Composure — Confidence and adaptability under pressure",
    };

    Object.entries(catScores).forEach(([cat, scores]) => {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      const below = scores.filter(s => s < 6).length;
      if (avg < 7 || below > 0) {
        entries.push({
          id: cat,
          userId: "",
          category: cat as WeaknessEntry["category"],
          description: labels[cat],
          occurrenceCount: below,
          lastSeen: completed[completed.length - 1]?.startedAt ?? new Date().toISOString(),
          relatedSessionIds: completed.filter(s => {
            const score = s.evaluation?.scores[cat.replace("_", "") as keyof typeof s.evaluation.scores];
            return typeof score === "number" && score < 6;
          }).map(s => s.id),
          improvementStatus: avg >= 7 ? "in_progress" : avg >= 5 ? "not_started" : "not_started",
        });
      }
    });

    return entries.sort((a, b) => a.occurrenceCount > b.occurrenceCount ? -1 : 1);
  }, [completed]);

  const statusStyle: Record<string, { bg: string; color: string; label: string }> = {
    not_started: { bg: "#FFF1F2", color: "#9F1239",  label: "Needs Work" },
    in_progress:  { bg: "#FFFBEB", color: "#92400E", label: "Improving" },
    resolved:     { bg: "#F0FDE4", color: "#3A6B00", label: "Resolved" },
  };

  const improvementTips: Record<string, string[]> = {
    problem_solving: ["Practice LeetCode daily — start with Easy, move to Medium.", "Always clarify requirements before coding.", "Dry-run your solution with edge cases before finalizing."],
    communication: ["Narrate your thought process out loud while coding.", "Use the 'think-aloud' technique in all practice sessions.", "Structure answers using STAR (Situation-Task-Action-Result)."],
    code_quality: ["Review clean code principles (SOLID, DRY, KISS).", "Write self-documenting variable names.", "Add inline comments for non-obvious logic."],
    composure: ["Practice under timed conditions regularly.", "Use breathing techniques before interviews.", "Reframe hints as help, not judgment — embrace them."],
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Weakness Tracker</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>AI-identified recurring weak areas based on your interview history</p>
      </div>

      {completed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center" style={{ background: "#fff", borderRadius: "16px", border: "1.5px solid #E8E8E2" }}>
          <AlertTriangle className="w-12 h-12 mb-4" style={{ color: "#E8E8E2" }} />
          <h3 className="font-bold mb-1" style={{ color: "#1A1A2E" }}>Complete interviews to track weaknesses</h3>
          <p className="text-sm" style={{ color: "#9394A0" }}>Your recurring weak areas will appear here after interviews</p>
        </div>
      ) : weaknesses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center" style={{ background: "#fff", borderRadius: "16px", border: "1.5px solid #E8E8E2" }}>
          <CheckCircle className="w-12 h-12 mb-4" style={{ color: "#C8F04D" }} />
          <h3 className="font-bold mb-1" style={{ color: "#1A1A2E" }}>No critical weaknesses detected!</h3>
          <p className="text-sm" style={{ color: "#9394A0" }}>All your scores are above threshold — great work!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {weaknesses.map(w => {
            const style = statusStyle[w.improvementStatus];
            const tips = improvementTips[w.category] ?? [];
            const catLabel = w.category.replace(/_/g, " ");
            return (
              <div key={w.id} className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: style.bg }}>
                      <AlertTriangle className="w-4 h-4" style={{ color: style.color }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold capitalize" style={{ color: "#1A1A2E" }}>{catLabel}</p>
                      <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>{w.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: style.bg, color: style.color }}>{style.label}</span>
                    {w.occurrenceCount > 0 && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F5F5EF", color: "#9394A0" }}>
                        {w.occurrenceCount}× below threshold
                      </span>
                    )}
                  </div>
                </div>

                {tips.length > 0 && (
                  <div className="mt-4 pl-11 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#9394A0" }}>Improvement Tips</p>
                    {tips.map((tip, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm" style={{ color: "#5C5F72" }}>
                        <TrendingUp className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: "#C8F04D" }} />
                        {tip}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="p-4 rounded-2xl flex items-center gap-3" style={{ background: "#EDE9FF", border: "1.5px solid #D8D0F8" }}>
            <RefreshCw className="w-4 h-4 shrink-0" style={{ color: "#7C53E8" }} />
            <p className="text-xs" style={{ color: "#5B21B6" }}>
              Weakness tracking updates automatically as you complete more interviews. Complete more sessions for more accurate insights.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
