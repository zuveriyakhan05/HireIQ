/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { ClipboardList, Download, FileText, BarChart2, MessageSquare, Code, ThumbsUp, ThumbsDown, Award } from "lucide-react";
import type { InterviewSession } from "../types";

interface AIInterviewReportProps {
  session: InterviewSession;
  onBack: () => void;
}

export default function AIInterviewReport({ session, onBack }: AIInterviewReportProps) {
  const [isPrinting, setIsPrinting] = useState(false);
  const { evaluation } = session;
  if (!evaluation) return null;

  const { scores, summary, strengths, weaknesses, verdict, suggestedLevel, detailedCritiques } = evaluation;

  const verdictStyle = {
    "Strong Hire":    { bg: "#F0FDE4", color: "#3A6B00", border: "#BBF7D0" },
    "Hire":           { bg: "#EDE9FF", color: "#5B21B6", border: "#D8D0F8" },
    "No Hire":        { bg: "#FFFBEB", color: "#92400E", border: "#FDE68A" },
    "Strong No Hire": { bg: "#FFF1F2", color: "#9F1239", border: "#FECDD3" },
  } as const;

  const vStyle = verdictStyle[verdict] ?? verdictStyle["Hire"];

  const scoreBarColor = (s: number) =>
    s >= 8 ? "#C8F04D" : s >= 6 ? "#7C53E8" : s >= 4 ? "#F59E0B" : "#EF4444";

  const handleExportPDF = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 300);
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6 print:p-4 print:space-y-4" id="ai-interview-report">

      {/* Actions bar — hidden when printing */}
      <div className="flex items-center justify-between print:hidden">
        <button onClick={onBack} className="text-sm font-semibold" style={{ color: "#7C53E8" }}>← Back</button>
        <button
          onClick={handleExportPDF}
          disabled={isPrinting}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-sm"
          style={{ background: "#1A1A2E", color: "#C8F04D" }}
        >
          <Download className="w-4 h-4" />
          {isPrinting ? "Preparing…" : "Export PDF"}
        </button>
      </div>

      {/* Report header */}
      <div className="p-6 rounded-2xl" style={{ background: "#1A1A2E" }}>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ClipboardList className="w-4 h-4" style={{ color: "#C8F04D" }} />
              <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: "#8A8FA8" }}>AI Interview Report</span>
            </div>
            <h1 className="text-xl font-black text-white">{session.challengeTitle}</h1>
            <p className="text-sm mt-1" style={{ color: "#8A8FA8" }}>
              {session.candidateName} · {session.role} · {session.language.toUpperCase()} · {session.difficulty}
            </p>
            <p className="text-xs mt-1" style={{ color: "#5C5F72" }}>
              {session.startedAt ? new Date(session.startedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""}
              {session.completedAt ? ` — ${new Date(session.completedAt).toLocaleTimeString()}` : ""}
            </p>
          </div>
          <div className="text-right">
            <span className="text-4xl font-black" style={{ color: "#C8F04D" }}>{scores.overall}</span>
            <span className="text-sm ml-1" style={{ color: "#8A8FA8" }}>/10</span>
            <div className="mt-2">
              <span className="text-xs font-bold px-3 py-1 rounded-full border" style={vStyle}>{verdict}</span>
            </div>
            <p className="text-xs mt-2" style={{ color: "#8A8FA8" }}>Level: {suggestedLevel}</p>
          </div>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
        <h3 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2" style={{ color: "#9394A0" }}>
          <BarChart2 className="w-3.5 h-3.5" /> Score Breakdown
        </h3>
        <div className="space-y-3">
          {[
            { label: "Overall",         val: scores.overall },
            { label: "Problem Solving", val: scores.problemSolving },
            { label: "Communication",   val: scores.communication },
            { label: "Code Quality",    val: scores.codeQuality },
            { label: "Composure",       val: scores.composure },
          ].map(({ label, val }) => (
            <div key={label}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-semibold" style={{ color: "#1A1A2E" }}>{label}</span>
                <span className="text-sm font-bold font-mono" style={{ color: "#5C5F72" }}>{val}/10</span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "#F0F0EA" }}>
                <div className="h-full rounded-full" style={{ width: `${val * 10}%`, background: scoreBarColor(val) }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI summary */}
      <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
        <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#9394A0" }}>
          <MessageSquare className="w-3.5 h-3.5" style={{ color: "#7C53E8" }} /> AI Synthesis
        </h3>
        <p className="text-sm leading-relaxed" style={{ color: "#5C5F72" }}>{summary}</p>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
          <h4 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-1.5" style={{ color: "#3A6B00" }}>
            <ThumbsUp className="w-3.5 h-3.5" /> Strengths
          </h4>
          <ul className="space-y-2">
            {strengths.map((s, i) => (
              <li key={i} className="text-sm flex items-start gap-2" style={{ color: "#5C5F72" }}>
                <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: "#C8F04D" }} />{s}
              </li>
            ))}
          </ul>
        </div>
        <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
          <h4 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-1.5" style={{ color: "#9F1239" }}>
            <ThumbsDown className="w-3.5 h-3.5" /> Areas to Improve
          </h4>
          <ul className="space-y-2">
            {weaknesses.map((w, i) => (
              <li key={i} className="text-sm flex items-start gap-2" style={{ color: "#5C5F72" }}>
                <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: "#EF4444" }} />{w}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Detailed critiques */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest flex items-center gap-2" style={{ color: "#9394A0" }}>
          <Award className="w-3.5 h-3.5" /> Dimensional Analysis
        </h3>
        {detailedCritiques.map((c, i) => (
          <div key={i} className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <div className="flex justify-between items-start mb-3" style={{ paddingBottom: "12px", borderBottom: "1px solid #F0F0EA" }}>
              <div>
                <p className="text-sm font-bold" style={{ color: "#1A1A2E" }}>{c.title}</p>
                <p className="text-[11px] uppercase" style={{ color: "#9394A0" }}>{c.category.replace("_", " ")}</p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: scoreBarColor(c.score) === "#C8F04D" ? "#F0FDE4" : "#EDE9FF", color: c.score >= 8 ? "#3A6B00" : "#5B21B6" }}>
                {c.score}/10
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "#3A6B00" }}>Demonstrated</p>
                <p style={{ color: "#5C5F72" }}>{c.positiveFeedback}</p>
              </div>
              <div className="md:border-l md:pl-4" style={{ borderColor: "#F0F0EA" }}>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: "#92400E" }}>Growth Areas</p>
                <p style={{ color: "#5C5F72" }}>{c.areasToImprove}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Submitted code */}
      {session.currentCode && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#9394A0" }}>
            <Code className="w-3.5 h-3.5" /> Submitted Code
          </h3>
          <div className="rounded-2xl overflow-hidden" style={{ background: "#1A1A2E" }}>
            <div className="flex items-center px-4 py-2.5" style={{ borderBottom: "1px solid #2D2D46" }}>
              <span className="text-[11px] font-mono uppercase" style={{ color: "#C8F04D" }}>{session.language}</span>
            </div>
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto" style={{ color: "#8A8FA8" }}>
              {session.currentCode}
            </pre>
          </div>
        </div>
      )}

      {/* Print styles */}
      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          body { background: white !important; }
          #ai-interview-report { max-width: 100%; }
        }
      `}</style>
    </div>
  );
}
