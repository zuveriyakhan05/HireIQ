/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Building2, Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import type { GeneratedQuestion } from "../types";
import { apiFetch } from "../api";

const COMPANIES = ["Google", "Meta", "Amazon", "Apple", "Microsoft", "Netflix", "Stripe", "Airbnb", "Uber", "LinkedIn", "Twitter/X", "Shopify", "Other"];
const ROLES = ["Software Engineer", "Senior Software Engineer", "Frontend Engineer", "Backend Engineer", "Full-Stack Engineer", "Data Engineer", "ML Engineer", "DevOps / SRE", "Engineering Manager", "Tech Lead"];

export default function CompanyRoleInterview() {
  const [company, setCompany] = useState("");
  const [customCompany, setCustomCompany] = useState("");
  const [role, setRole] = useState("");
  const [level, setLevel] = useState("Mid-level");
  const [isGenerating, setIsGenerating] = useState(false);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const effectiveCompany = company === "Other" ? customCompany : company;

  const handleGenerate = async () => {
    if (!effectiveCompany.trim() || !role.trim()) { setError("Please select both a company and a role."); return; }
    setIsGenerating(true); setError(null); setQuestions([]);

    try {
      const res = await apiFetch("/api/interview/company-role-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: effectiveCompany, role, level }),
      });
      if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Backend unavailable");
      const data = await res.json();
      setQuestions(data.questions);
    } catch {
      setQuestions(generateCompanyQuestions(effectiveCompany, role, level));
    } finally {
      setIsGenerating(false);
    }
  };

  const typeColor: Record<string, { bg: string; color: string }> = {
    technical:     { bg: "#EDE9FF", color: "#7C53E8" },
    behavioral:    { bg: "#F0FDE4", color: "#3A6B00" },
    system_design: { bg: "#FFFBEB", color: "#92400E" },
    coding:        { bg: "#F5F3FF", color: "#6D28D9" },
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Company / Role Prep</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>Get company-specific and role-specific interview questions to practice</p>
      </div>

      {/* Config */}
      <div className="p-5 rounded-2xl space-y-4" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Company *</label>
            <select
              value={company}
              onChange={e => setCompany(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
            >
              <option value="">Select company…</option>
              {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {company === "Other" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Company Name *</label>
              <input
                type="text"
                value={customCompany}
                onChange={e => setCustomCompany(e.target.value)}
                placeholder="e.g. Notion, Figma…"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Role *</label>
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
            >
              <option value="">Select role…</option>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Level</label>
            <select
              value={level}
              onChange={e => setLevel(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
            >
              {["Junior (L3)", "Mid-level (L4)", "Senior (L5)", "Staff (L6)", "Principal (L7)"].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={isGenerating || !effectiveCompany.trim() || !role.trim()}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm transition-all disabled:opacity-60"
          style={{ background: "#1A1A2E", color: "#C8F04D" }}
        >
          {isGenerating ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Loading {effectiveCompany} Questions…</>
          ) : (
            <><Building2 className="w-4 h-4" /> Get {effectiveCompany || "Company"} Interview Questions</>
          )}
        </button>
      </div>

      {/* Questions */}
      {questions.length > 0 && (
        <div className="space-y-3 animate-fadeIn">
          <p className="text-sm font-semibold" style={{ color: "#5C5F72" }}>
            {questions.length} questions for <span style={{ color: "#1A1A2E" }}>{role}</span> at <span style={{ color: "#7C53E8" }}>{effectiveCompany}</span> · {level}
          </p>
          {questions.map((q, i) => (
            <div key={q.id} className="rounded-2xl overflow-hidden" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <button
                className="w-full flex items-start justify-between p-5 text-left"
                onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5" style={{ background: "#F5F5EF", color: "#9394A0" }}>{i + 1}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-relaxed" style={{ color: "#1A1A2E" }}>{q.question}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={typeColor[q.type] ?? typeColor.technical}>{q.type.replace("_", " ")}</span>
                      <span className="text-[11px]" style={{ color: "#9394A0" }}>{q.topic}</span>
                    </div>
                  </div>
                </div>
                {expandedId === q.id ? <ChevronUp className="w-4 h-4 shrink-0 mt-1" style={{ color: "#9394A0" }} /> : <ChevronDown className="w-4 h-4 shrink-0 mt-1" style={{ color: "#9394A0" }} />}
              </button>

              {expandedId === q.id && q.sampleAnswer && (
                <div className="px-5 pb-5 pt-4 animate-fadeIn" style={{ borderTop: "1px solid #F0F0EA" }}>
                  <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: "#3A6B00" }}>Guidance</p>
                  <p className="text-sm leading-relaxed" style={{ color: "#5C5F72" }}>{q.sampleAnswer}</p>
                  {q.followUpQuestions && q.followUpQuestions.length > 0 && (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: "#92400E" }}>Possible Follow-ups</p>
                      {q.followUpQuestions.map((fq, fi) => (
                        <p key={fi} className="text-sm" style={{ color: "#5C5F72" }}>↳ {fq}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function generateCompanyQuestions(company: string, role: string, level: string): GeneratedQuestion[] {
  const companyLower = company.toLowerCase();
  const isGoogleLike = ["google", "meta", "facebook", "amazon"].includes(companyLower);
  const isFintechLike = ["stripe", "shopify", "square", "plaid"].includes(companyLower);
  const isSenior = level.toLowerCase().includes("senior") || level.toLowerCase().includes("staff") || level.toLowerCase().includes("principal");

  const questions: GeneratedQuestion[] = [
    { id: "cq1", type: "technical", question: `At ${company}, how would you design a highly available API that handles millions of requests per day?`, difficulty: "Hard", topic: "System Design", sampleAnswer: `Focus on: horizontal scaling, load balancers, caching (Redis), database replication, rate limiting, and circuit breakers. Mention monitoring with ${company === "Google" ? "Cloud Monitoring" : "Prometheus/Grafana"}.`, followUpQuestions: ["How would you handle database migrations with zero downtime?", "What monitoring/alerting would you set up?"] },
    { id: "cq2", type: "behavioral", question: `${company} values ${isGoogleLike ? "innovation and data-driven decisions" : "customer obsession and ownership"}. Tell me about a time you demonstrated this.`, difficulty: "Medium", topic: company + " Culture", sampleAnswer: "Use STAR method. Focus on the specific company value. For Amazon: describe ownership — a situation where you took initiative beyond your scope." },
    { id: "cq3", type: "coding", question: isGoogleLike ? "Given a list of integers, find all pairs that sum to a target value. Optimize for O(n) time complexity." : "Implement a function that flattens a nested object structure.", difficulty: "Medium", topic: "Algorithms" },
    { id: "cq4", type: "technical", question: isFintechLike ? `How would you ensure ACID compliance and prevent race conditions in a financial transaction system at ${company}'s scale?` : `Explain how ${company} might architect its core data pipeline for real-time processing.`, difficulty: "Hard", topic: isFintechLike ? "Databases & Transactions" : "Data Architecture" },
    { id: "cq5", type: "behavioral", question: isSenior ? `As a senior engineer at ${company}, how would you mentor junior engineers while still meeting your own delivery commitments?` : `Describe how you've collaborated with product managers and designers to ship a feature at previous companies.`, difficulty: "Medium", topic: "Leadership & Collaboration" },
    { id: "cq6", type: "system_design", question: `Design ${company === "Uber" || company === "Lyft" ? "a ride-matching system" : company === "Airbnb" ? "a booking availability system" : `a core feature of ${company}'s product`} at scale.`, difficulty: "Hard", topic: "System Design", followUpQuestions: ["How would you handle peak load?", "What's your database sharding strategy?"] },
    { id: "cq7", type: "technical", question: "Walk me through how you would approach a P0 production incident. What's your incident response process?", difficulty: "Medium", topic: "Incident Management", sampleAnswer: "Structure: 1) Detect & Alert, 2) Triage severity, 3) Form incident bridge, 4) Mitigate first (rollback/feature flag), 5) Investigate root cause, 6) Post-mortem with action items." },
    { id: "cq8", type: "behavioral", question: `Tell me about the most technically complex project you've owned end-to-end. How does it relate to ${role} work at ${company}?`, difficulty: "Hard", topic: "Technical Depth" },
  ];

  return questions;
}
