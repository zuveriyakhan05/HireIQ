/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from "react";
import { Zap, TrendingUp, Target, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { InterviewSession, ReadinessScore } from "../types";

interface AIReadinessScoreProps {
  sessions: InterviewSession[];
}

export default function AIReadinessScorePage({ sessions }: AIReadinessScoreProps) {
  const navigate = useNavigate();
  const completed = sessions.filter(s => s.status === "completed" && s.evaluation);

  const score: ReadinessScore = useMemo(() => {
    if (completed.length === 0) {
      return {
        overall: 0,
        breakdown: { technicalSkills: 0, communicationSkills: 0, problemSolving: 0, systemDesign: 0, behavioralReadiness: 0 },
        badge: "Not Ready",
        lastCalculated: new Date().toISOString(),
        improvementAreas: ["Complete at least one coding interview", "Analyze your resume", "Generate personalized questions"],
      };
    }

    const avg = (key: "overall" | "problemSolving" | "communication" | "codeQuality" | "composure") =>
      completed.reduce((a, s) => a + (s.evaluation?.scores[key] ?? 0), 0) / completed.length;

    const technical = Math.round(avg("problemSolving") * 10);
    const communication = Math.round(avg("communication") * 10);
    const problemSolving = Math.round(avg("problemSolving") * 10);
    const systemDesign = completed.length >= 3 ? Math.round(avg("codeQuality") * 8) : Math.round(avg("codeQuality") * 5);
    const behavioral = Math.round(avg("composure") * 10);
    const overall = Math.round((technical + communication + problemSolving + systemDesign + behavioral) / 5);

    const badge: ReadinessScore["badge"] = overall >= 80 ? "Top Candidate" : overall >= 60 ? "Interview Ready" : overall >= 35 ? "Developing" : "Not Ready";

    const improvements: string[] = [];
    if (technical < 60) improvements.push("Practice more coding challenges — focus on data structures and algorithms");
    if (communication < 60) improvements.push("Work on narrating your thought process during problem-solving");
    if (systemDesign < 60) improvements.push("Study system design concepts — scalability, caching, databases");
    if (behavioral < 60) improvements.push("Prepare STAR-method answers for behavioral questions");
    if (completed.length < 5) improvements.push(`Complete ${5 - completed.length} more interviews for a more accurate score`);

    return { overall, breakdown: { technicalSkills: technical, communicationSkills: communication, problemSolving, systemDesign, behavioralReadiness: behavioral }, badge, lastCalculated: new Date().toISOString(), improvementAreas: improvements };
  }, [completed]);

  const badgeStyle: Record<ReadinessScore["badge"], { bg: string; color: string; border: string }> = {
    "Top Candidate":    { bg: "#F0FDE4", color: "#3A6B00", border: "#BBF7D0" },
    "Interview Ready":  { bg: "#EDE9FF", color: "#5B21B6", border: "#D8D0F8" },
    "Developing":       { bg: "#FFFBEB", color: "#92400E", border: "#FDE68A" },
    "Not Ready":        { bg: "#FFF1F2", color: "#9F1239", border: "#FECDD3" },
  };

  const bStyle = badgeStyle[score.badge];

  const gaugeAngle = (score.overall / 100) * 180 - 90; // -90 to 90 degrees
  const barColor = (v: number) => v >= 70 ? "#C8F04D" : v >= 50 ? "#7C53E8" : v >= 30 ? "#F59E0B" : "#EF4444";

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>AI Readiness Score</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>
          A composite score calculated from all your interview performance data
        </p>
      </div>

      {/* Hero score */}
      <div className="p-8 rounded-2xl flex flex-col items-center" style={{ background: "#1A1A2E" }}>
        {/* Gauge */}
        <div className="relative w-48 h-24 mb-4 overflow-hidden">
          <svg viewBox="0 0 100 50" className="w-full h-full">
            {/* Background arc */}
            <path d="M 5 50 A 45 45 0 0 1 95 50" fill="none" stroke="#232340" strokeWidth="8" strokeLinecap="round" />
            {/* Score arc */}
            <path
              d="M 5 50 A 45 45 0 0 1 95 50"
              fill="none"
              stroke="#C8F04D"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(score.overall / 100) * 141.4} 141.4`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <span className="text-4xl font-black text-white leading-none">{score.overall}</span>
            <span className="text-xs" style={{ color: "#8A8FA8" }}>/ 100</span>
          </div>
        </div>

        <span className="text-lg font-bold px-5 py-2 rounded-full border" style={bStyle}>
          {score.badge}
        </span>

        <p className="text-xs mt-3" style={{ color: "#8A8FA8" }}>
          Based on {completed.length} completed interview{completed.length !== 1 ? "s" : ""} ·
          Last updated {new Date(score.lastCalculated).toLocaleDateString()}
        </p>
      </div>

      {/* Breakdown */}
      <div className="p-6 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
        <h3 className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "#9394A0" }}>Score Breakdown</h3>
        <div className="space-y-4">
          {[
            { label: "Technical Skills",       val: score.breakdown.technicalSkills },
            { label: "Communication Skills",   val: score.breakdown.communicationSkills },
            { label: "Problem Solving",        val: score.breakdown.problemSolving },
            { label: "System Design",          val: score.breakdown.systemDesign },
            { label: "Behavioral Readiness",   val: score.breakdown.behavioralReadiness },
          ].map(({ label, val }) => (
            <div key={label}>
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-sm font-semibold" style={{ color: "#1A1A2E" }}>{label}</span>
                <span className="text-sm font-bold font-mono" style={{ color: "#5C5F72" }}>{val}/100</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ background: "#F0F0EA" }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${val}%`, background: barColor(val) }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Improvement areas */}
      {score.improvementAreas.length > 0 && (
        <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
          <h3 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2" style={{ color: "#9394A0" }}>
            <Target className="w-3.5 h-3.5" /> Priority Improvements
          </h3>
          <div className="space-y-3">
            {score.improvementAreas.map((area, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5" style={{ background: "#EDE9FF", color: "#7C53E8" }}>{i + 1}</span>
                <p className="text-sm" style={{ color: "#5C5F72" }}>{area}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button onClick={() => navigate("/practice-plan")} className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm" style={{ background: "#7C53E8", color: "#fff" }}>
          <TrendingUp className="w-4 h-4" /> Build Practice Plan
        </button>
        <button onClick={() => navigate("/coding-interview")} className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm" style={{ background: "#C8F04D", color: "#1A1A2E" }}>
          <Zap className="w-4 h-4" /> Practice Coding
        </button>
        <button onClick={() => navigate("/generate")} className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm" style={{ background: "#F5F5EF", color: "#1A1A2E", border: "1.5px solid #E8E8E2" }}>
          <ArrowRight className="w-4 h-4" /> Generate Questions
        </button>
      </div>

      {completed.length === 0 && (
        <div className="p-4 rounded-2xl text-center" style={{ background: "#EDE9FF", border: "1.5px solid #D8D0F8" }}>
          <p className="text-xs" style={{ color: "#5B21B6" }}>
            🚀 Complete your first coding or voice interview to get an accurate readiness score!
          </p>
        </div>
      )}
    </div>
  );
}
