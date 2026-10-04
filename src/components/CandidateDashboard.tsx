/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Zap, BarChart2, History, Code2, Mic, Wand2, FileText,
  Briefcase, AlertTriangle, BookOpen, Building2, ArrowRight, TrendingUp,
} from "lucide-react";
import type { User, InterviewSession, ReadinessScore } from "../types";

interface CandidateDashboardProps {
  currentUser: User;
  sessions: InterviewSession[];
}

const quickActions = [
  { to: "/coding-interview", icon: Code2,   label: "Start Coding Interview", color: "#C8F04D", textColor: "#1A1A2E" },
  { to: "/voice-interview",  icon: Mic,     label: "Voice Interview",        color: "#7C53E8", textColor: "#fff" },
  { to: "/generate",         icon: Wand2,   label: "Generate Interview Prep",color: "#1A1A2E", textColor: "#C8F04D" },
  { to: "/company-role",     icon: Building2,label: "Company Role Prep",     color: "#EDE9FF", textColor: "#7C53E8" },
];

const modules = [
  { to: "/resume",          icon: FileText,       label: "Resume Analyzer",         desc: "AI analysis of your resume with improvement tips" },
  { to: "/job-description", icon: Briefcase,      label: "JD Analyzer",             desc: "Extract key requirements from any job posting" },
  { to: "/match",           icon: BarChart2,      label: "Resume–JD Match",         desc: "Score how well your resume fits a role" },
  { to: "/analytics",       icon: TrendingUp,     label: "Interview Analytics",     desc: "Track your performance across all sessions" },
  { to: "/weaknesses",      icon: AlertTriangle,  label: "Weakness Tracker",        desc: "Identify and resolve recurring weak areas" },
  { to: "/practice-plan",   icon: BookOpen,       label: "Practice Plan",           desc: "AI-generated personalized study roadmap" },
];

export default function CandidateDashboard({ currentUser, sessions }: CandidateDashboardProps) {
  const navigate = useNavigate();
  const [readiness, setReadiness] = useState<ReadinessScore | null>(null);

  const completedSessions = sessions.filter(s => s.status === "completed" && s.evaluation);
  const recentSessions = completedSessions.slice(0, 3);
  const avgScore = completedSessions.length
    ? (completedSessions.reduce((acc, s) => acc + (s.evaluation?.scores.overall ?? 0), 0) / completedSessions.length)
    : null;

  // Derive a simple readiness score from session history
  useEffect(() => {
    if (completedSessions.length === 0) return;
    const avg = completedSessions.reduce((acc, s) => acc + (s.evaluation?.scores.overall ?? 0), 0) / completedSessions.length;
    const overall = Math.round((avg / 10) * 100);
    setReadiness({
      overall,
      breakdown: {
        technicalSkills: Math.round((completedSessions.reduce((acc, s) => acc + (s.evaluation?.scores.problemSolving ?? 0), 0) / completedSessions.length) * 10),
        communicationSkills: Math.round((completedSessions.reduce((acc, s) => acc + (s.evaluation?.scores.communication ?? 0), 0) / completedSessions.length) * 10),
        problemSolving: Math.round((completedSessions.reduce((acc, s) => acc + (s.evaluation?.scores.problemSolving ?? 0), 0) / completedSessions.length) * 10),
        systemDesign: 40,
        behavioralReadiness: 55,
      },
      badge: overall >= 80 ? "Top Candidate" : overall >= 60 ? "Interview Ready" : overall >= 40 ? "Developing" : "Not Ready",
      lastCalculated: new Date().toISOString(),
      improvementAreas: [],
    });
  }, [sessions]);

  const badgeStyle: Record<string, { bg: string; color: string }> = {
    "Top Candidate":    { bg: "#F0FDE4", color: "#3A6B00" },
    "Interview Ready":  { bg: "#EDE9FF", color: "#7C53E8" },
    "Developing":       { bg: "#FFFBEB", color: "#92400E" },
    "Not Ready":        { bg: "#FFF1F2", color: "#9F1239" },
  };

  const verdictColor = (v?: string) => {
    if (v === "Strong Hire" || v === "Hire") return "#3A6B00";
    if (v === "No Hire")     return "#92400E";
    if (v === "Strong No Hire") return "#9F1239";
    return "#5C5F72";
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">

      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>
            Welcome back, {currentUser.name.split(" ")[0]} 👋
          </h1>
          <p className="text-sm mt-1" style={{ color: "#9394A0" }}>
            Your AI Career Interview Coach — let's keep improving
          </p>
        </div>
        {readiness && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center font-black text-lg" style={{ background: "#1A1A2E", color: "#C8F04D" }}>
              {readiness.overall}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#9394A0" }}>Readiness</p>
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={badgeStyle[readiness.badge] ?? badgeStyle["Not Ready"]}
              >
                {readiness.badge}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Stats row */}
      {completedSessions.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Interviews Done",  value: completedSessions.length.toString(), icon: History,   color: "#EDE9FF", textColor: "#7C53E8" },
            { label: "Avg Score",        value: avgScore ? `${avgScore.toFixed(1)}/10` : "N/A", icon: Zap, color: "#F0FDE4", textColor: "#3A6B00" },
            { label: "Best Score",       value: completedSessions.length ? `${Math.max(...completedSessions.map(s => s.evaluation?.scores.overall ?? 0))}/10` : "N/A", icon: TrendingUp, color: "#FFFBEB", textColor: "#92400E" },
            { label: "Hires",            value: completedSessions.filter(s => s.evaluation?.verdict === "Hire" || s.evaluation?.verdict === "Strong Hire").length.toString(), icon: BarChart2, color: "#F5F3FF", textColor: "#7C53E8" },
          ].map(({ label, value, icon: Icon, color, textColor }) => (
            <div key={label} className="p-4 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-2" style={{ background: color }}>
                <Icon className="w-4 h-4" style={{ color: textColor }} />
              </div>
              <p className="text-xl font-black" style={{ color: "#1A1A2E" }}>{value}</p>
              <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "#9394A0" }}>Quick Start</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(({ to, icon: Icon, label, color, textColor }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="flex flex-col items-start gap-3 p-4 rounded-2xl text-left transition-all hover:scale-[1.02]"
              style={{ background: color, border: "1.5px solid transparent" }}
            >
              <Icon className="w-5 h-5" style={{ color: textColor }} />
              <span className="text-xs font-bold leading-tight" style={{ color: textColor }}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* All modules grid */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest mb-3" style={{ color: "#9394A0" }}>All Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map(({ to, icon: Icon, label, desc }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="group flex items-start gap-3 p-5 rounded-2xl text-left transition-all hover:shadow-md"
              style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#F5F5EF" }}>
                <Icon className="w-4 h-4" style={{ color: "#7C53E8" }} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold" style={{ color: "#1A1A2E" }}>{label}</p>
                <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#9394A0" }}>{desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5" style={{ color: "#7C53E8" }} />
            </button>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      {recentSessions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: "#9394A0" }}>Recent Interviews</h2>
            <button onClick={() => navigate("/history")} className="text-xs font-semibold" style={{ color: "#7C53E8" }}>View all →</button>
          </div>
          <div className="space-y-3">
            {recentSessions.map(s => (
              <div key={s.id} className="flex items-center justify-between px-5 py-4 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate" style={{ color: "#1A1A2E" }}>{s.challengeTitle}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#9394A0" }}>{s.role} · {s.difficulty} · {new Date(s.startedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  <span className="text-sm font-black" style={{ color: "#1A1A2E" }}>{s.evaluation?.scores.overall}/10</span>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F5F5EF", color: verdictColor(s.evaluation?.verdict) }}>
                    {s.evaluation?.verdict}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {sessions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: "#EDE9FF" }}>
            <Zap className="w-8 h-8" style={{ color: "#7C53E8" }} />
          </div>
          <h3 className="text-lg font-bold mb-2" style={{ color: "#1A1A2E" }}>Start your first interview</h3>
          <p className="text-sm max-w-sm mb-6" style={{ color: "#9394A0" }}>
            No sessions yet. Jump into a coding interview, upload your resume, or generate a personalized practice plan.
          </p>
          <button
            onClick={() => navigate("/coding-interview")}
            className="btn-lime px-6 py-3"
          >
            Start Coding Interview →
          </button>
        </div>
      )}
    </div>
  );
}
