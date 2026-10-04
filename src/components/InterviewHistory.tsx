/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { History, Filter, ChevronRight, Eye } from "lucide-react";
import type { InterviewSession } from "../types";

interface InterviewHistoryProps {
  sessions: InterviewSession[];
  onViewEvaluation: (session: InterviewSession) => void;
}

export default function InterviewHistory({ sessions, onViewEvaluation }: InterviewHistoryProps) {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = sessions.filter(s => {
    if (filterStatus !== "all" && s.status !== filterStatus) return false;
    if (filterDifficulty !== "all" && s.difficulty !== filterDifficulty) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return s.challengeTitle.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.candidateName.toLowerCase().includes(q);
    }
    return true;
  }).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  const verdictColor: Record<string, string> = {
    "Strong Hire":    "#3A6B00",
    "Hire":           "#7C53E8",
    "No Hire":        "#92400E",
    "Strong No Hire": "#9F1239",
  };

  const verdictBg: Record<string, string> = {
    "Strong Hire":    "#F0FDE4",
    "Hire":           "#EDE9FF",
    "No Hire":        "#FFFBEB",
    "Strong No Hire": "#FFF1F2",
  };

  const statusStyle: Record<string, { bg: string; color: string }> = {
    completed: { bg: "#F0FDE4", color: "#3A6B00" },
    ongoing:   { bg: "#EDE9FF", color: "#7C53E8" },
    pending:   { bg: "#F5F5EF", color: "#9394A0" },
    failed:    { bg: "#FFF1F2", color: "#9F1239" },
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Interview History</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>All your past interview sessions — click any to view the full report</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search by challenge, role, or name…"
          className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
          style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
          onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
          onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
        />
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 shrink-0" style={{ color: "#9394A0" }} />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="rounded-xl px-3 py-2.5 text-sm outline-none"
            style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="ongoing">Ongoing</option>
            <option value="pending">Pending</option>
          </select>
          <select
            value={filterDifficulty}
            onChange={e => setFilterDifficulty(e.target.value)}
            className="rounded-xl px-3 py-2.5 text-sm outline-none"
            style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}
          >
            <option value="all">All Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      <p className="text-xs" style={{ color: "#9394A0" }}>{filtered.length} session{filtered.length !== 1 ? "s" : ""} found</p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center" style={{ background: "#fff", borderRadius: "16px", border: "1.5px solid #E8E8E2" }}>
          <History className="w-12 h-12 mb-4" style={{ color: "#E8E8E2" }} />
          <h3 className="font-bold mb-1" style={{ color: "#1A1A2E" }}>
            {sessions.length === 0 ? "No interviews yet" : "No matches found"}
          </h3>
          <p className="text-sm" style={{ color: "#9394A0" }}>
            {sessions.length === 0 ? "Start your first coding interview to see history here" : "Try adjusting your filters"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(s => {
            const stat = statusStyle[s.status] ?? statusStyle.pending;
            const v = s.evaluation?.verdict;
            return (
              <button
                key={s.id}
                onClick={() => s.status === "completed" && s.evaluation ? onViewEvaluation(s) : undefined}
                disabled={s.status !== "completed"}
                className="w-full flex items-center justify-between px-5 py-4 rounded-2xl text-left transition-all hover:shadow-sm disabled:cursor-default"
                style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-black text-sm" style={{ background: "#F5F5EF", color: "#1A1A2E" }}>
                    {s.evaluation?.scores.overall ?? "—"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: "#1A1A2E" }}>{s.challengeTitle}</p>
                    <p className="text-xs mt-0.5 truncate" style={{ color: "#9394A0" }}>
                      {s.role} · {s.language.toUpperCase()} · {s.difficulty} · {new Date(s.startedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-4">
                  {v && (
                    <span className="hidden sm:block text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: verdictBg[v] ?? "#F5F5EF", color: verdictColor[v] ?? "#5C5F72" }}>
                      {v}
                    </span>
                  )}
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ background: stat.bg, color: stat.color }}>
                    {s.status}
                  </span>
                  {s.status === "completed" && <Eye className="w-4 h-4" style={{ color: "#9394A0" }} />}
                  {s.status !== "completed" && <ChevronRight className="w-4 h-4" style={{ color: "#9394A0" }} />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
