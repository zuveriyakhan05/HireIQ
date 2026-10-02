/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Check, X, AlertTriangle, Code, Award, ThumbsUp, ThumbsDown, MessageSquare, Briefcase, Zap } from "lucide-react";
import { InterviewEvaluation, InterviewSession } from "../types";

interface EvaluationReportProps {
  evaluation: InterviewEvaluation;
  session: InterviewSession;
  onBack: () => void;
}

export default function EvaluationReport({ evaluation, session, onBack }: EvaluationReportProps) {
  const [showCode, setShowCode] = useState(false);
  const { scores, summary, strengths, weaknesses, verdict, suggestedLevel, detailedCritiques } = evaluation;

  const verdictStyle = {
    "Strong Hire":    { bg: "#F0FDE4", color: "#3A6B00", border: "#BBF7D0" },
    "Hire":           { bg: "#EDE9FF", color: "#5B21B6", border: "#D8D0F8" },
    "No Hire":        { bg: "#FFFBEB", color: "#92400E", border: "#FDE68A" },
    "Strong No Hire": { bg: "#FFF1F2", color: "#9F1239", border: "#FECDD3" },
  } as const;

  const scoreBarColor = (s: number) =>
    s >= 8 ? "#C8F04D" : s >= 6 ? "#7C53E8" : s >= 4 ? "#F59E0B" : "#EF4444";

  const scoreLabel = (s: number) =>
    s >= 8 ? "Excellent" : s >= 6 ? "Proficient" : s >= 4 ? "Needs Practice" : "Struggled";

  const vStyle = verdictStyle[verdict] ?? verdictStyle["Hire"];

  return (
    <div id="evaluation-report-view" className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto" style={{ color: "#1A1A2E" }}>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Evaluation Report</h1>
          <p className="text-sm mt-1" style={{ color: "#9394A0" }}>
            {session.candidateName} · {session.candidateEmail} · {session.role}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold border" style={vStyle}>
            {verdict}
          </span>
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold" style={{ background: "#F5F5EF", color: "#5C5F72", border: "1.5px solid #E8E8E2" }}>
            Level: {suggestedLevel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: Score card */}
        <div className="lg:col-span-1 space-y-5">
          <div className="p-6 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h3 className="text-xs font-semibold uppercase tracking-widest mb-5 flex items-center gap-2" style={{ color: "#9394A0" }}>
              <Zap className="w-3.5 h-3.5" style={{ color: "#C8F04D" }} />
              Rating Breakdown
            </h3>

            {/* Overall circle */}
            <div className="flex flex-col items-center mb-6 pb-6" style={{ borderBottom: "1.5px solid #F0F0EA" }}>
              <div className="w-28 h-28 rounded-full flex flex-col items-center justify-center" style={{ background: "#F5F5EF", border: "4px solid #E8E8E2" }}>
                <span className="text-4xl font-black" style={{ color: "#1A1A2E" }}>{scores.overall}</span>
                <span className="text-[10px] font-medium mt-0.5" style={{ color: "#C8C8C0" }}>/ 10</span>
              </div>
              <p className="text-sm font-bold mt-3" style={{ color: "#1A1A2E" }}>Overall Rating</p>
              <p className="text-xs mt-0.5 font-semibold" style={{ color: "#7C53E8" }}>{scoreLabel(scores.overall)}</p>
            </div>

            {/* Score bars */}
            <div className="space-y-4">
              {[
                { label: "Problem Solving", val: scores.problemSolving },
                { label: "Communication",   val: scores.communication },
                { label: "Code Quality",    val: scores.codeQuality },
                { label: "Composure",       val: scores.composure },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-semibold" style={{ color: "#1A1A2E" }}>{item.label}</span>
                    <span className="text-xs font-bold font-mono" style={{ color: "#5C5F72" }}>{item.val}/10</span>
                  </div>
                  <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "#F0F0EA" }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${item.val * 10}%`, background: scoreBarColor(item.val) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Session metadata */}
          <div className="p-5 rounded-2xl space-y-3 text-sm" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h4 className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#9394A0" }}>Session Info</h4>
            {[
              { k: "Challenge", v: session.challengeTitle },
              { k: "Difficulty", v: session.difficulty },
              { k: "Language",   v: session.language.toUpperCase() },
              { k: "Completed",  v: session.completedAt ? new Date(session.completedAt).toLocaleDateString() : "Just now" },
            ].map(({ k, v }) => (
              <div key={k} className="flex justify-between items-center text-xs">
                <span style={{ color: "#9394A0" }}>{k}</span>
                <span className="font-semibold" style={{ color: "#1A1A2E" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Summary + strengths/weaknesses + critiques */}
        <div className="lg:col-span-2 space-y-5">

          {/* Summary */}
          <div className="p-6 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#9394A0" }}>
              <MessageSquare className="w-3.5 h-3.5" style={{ color: "#7C53E8" }} />
              AI Interviewer Synthesis
            </h3>
            <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "#5C5F72" }}>{summary}</p>
          </div>

          {/* Strengths + Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h4 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-1.5" style={{ color: "#3A6B00" }}>
                <ThumbsUp className="w-3.5 h-3.5" />
                Key Strengths
              </h4>
              <ul className="space-y-2">
                {strengths.length === 0 && <p className="text-xs italic" style={{ color: "#C8C8C0" }}>No strengths highlighted.</p>}
                {strengths.map((str, i) => (
                  <li key={i} className="flex gap-2.5 items-start text-sm" style={{ color: "#5C5F72" }}>
                    <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: "#F0FDE4" }}>
                      <Check className="w-2.5 h-2.5" style={{ color: "#3A6B00" }} />
                    </span>
                    {str}
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h4 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-1.5" style={{ color: "#9F1239" }}>
                <ThumbsDown className="w-3.5 h-3.5" />
                Areas to Improve
              </h4>
              <ul className="space-y-2">
                {weaknesses.length === 0 && <p className="text-xs italic" style={{ color: "#C8C8C0" }}>No weaknesses flagged.</p>}
                {weaknesses.map((w, i) => (
                  <li key={i} className="flex gap-2.5 items-start text-sm" style={{ color: "#5C5F72" }}>
                    <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: "#FFF1F2" }}>
                      <AlertTriangle className="w-2.5 h-2.5" style={{ color: "#9F1239" }} />
                    </span>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Detailed critiques */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest flex items-center gap-2" style={{ color: "#9394A0" }}>
              <Briefcase className="w-3.5 h-3.5" />
              Detailed Dimensional Critique
            </h3>

            {detailedCritiques.map((crit, idx) => (
              <div key={idx} className="p-5 rounded-2xl space-y-3" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <div className="flex justify-between items-start" style={{ paddingBottom: "10px", borderBottom: "1px solid #F0F0EA" }}>
                  <div>
                    <h4 className="text-sm font-bold capitalize" style={{ color: "#1A1A2E" }}>{crit.title}</h4>
                    <span className="text-[11px] uppercase" style={{ color: "#9394A0" }}>{crit.category.replace("_", " ")}</span>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-bold"
                    style={{ background: crit.score >= 8 ? "#F0FDE4" : crit.score >= 6 ? "#EDE9FF" : "#FFFBEB", color: crit.score >= 8 ? "#3A6B00" : crit.score >= 6 ? "#5B21B6" : "#92400E" }}
                  >
                    {crit.score}/10
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "#3A6B00" }}>Demonstrated</p>
                    <p style={{ color: "#5C5F72" }}>{crit.positiveFeedback}</p>
                  </div>
                  <div className="pt-3 md:pt-0 md:pl-4" style={{ borderLeft: "1px solid #F0F0EA", paddingLeft: "16px" }}>
                    <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "#92400E" }}>Growth Areas</p>
                    <p style={{ color: "#5C5F72" }}>{crit.areasToImprove}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Submitted code toggle */}
          <div>
            <button
              onClick={() => setShowCode(!showCode)}
              className="w-full flex items-center justify-between px-5 py-3.5 rounded-2xl transition"
              style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}
            >
              <span className="text-sm font-semibold flex items-center gap-2" style={{ color: "#1A1A2E" }}>
                <Code className="w-4 h-4" style={{ color: "#7C53E8" }} />
                {showCode ? "Hide Submitted Code" : "View Submitted Code"}
              </span>
              <span className="text-xs font-bold" style={{ color: "#7C53E8" }}>{showCode ? "▲ Collapse" : "▼ Expand"}</span>
            </button>

            {showCode && (
              <div className="mt-2 rounded-2xl overflow-hidden" style={{ background: "#1A1A2E" }}>
                <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: "1px solid #2D2D46" }}>
                  <span className="text-[11px] font-mono uppercase" style={{ color: "#C8F04D" }}>{session.language}</span>
                </div>
                <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto" style={{ color: "#8A8FA8" }}>
                  {session.currentCode || "// No code was written."}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
