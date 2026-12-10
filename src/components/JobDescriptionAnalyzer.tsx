/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Briefcase, Sparkles, Loader2, AlertTriangle, RotateCcw, CheckCircle, Tag } from "lucide-react";
import type { JDAnalysis } from "../types";
import { apiFetch } from "../api";

export default function JobDescriptionAnalyzer() {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jdText, setJdText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<JDAnalysis | null>(null);
  const [savedJdId, setSavedJdId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!jdText.trim()) { setError("Please paste a job description."); return; }
    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);

    try {
      const res = await apiFetch("/api/jd/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, role, jdText }),
      });

      if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Backend unavailable");
      const data = await res.json();
      setAnalysis(data.analysis);
      setSavedJdId(data.id ?? null);
    } catch {
      setAnalysis(generateMockJDAnalysis(jdText, role));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setCompany(""); setRole(""); setJdText(""); setAnalysis(null); setError(null); setSavedJdId(null);
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Job Description Analyzer</h1>
          <p className="text-sm mt-1" style={{ color: "#9394A0" }}>Paste any job posting — AI extracts required skills, responsibilities, and interview topics</p>
        </div>
        {analysis && (
          <button onClick={handleReset} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl transition" style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}>
            <RotateCcw className="w-3.5 h-3.5" /> New Analysis
          </button>
        )}
      </div>

      {!analysis ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Company Name (optional)</label>
              <input
                type="text"
                value={company}
                onChange={e => setCompany(e.target.value)}
                placeholder="e.g. Google, Meta, Stripe…"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Role Title (optional)</label>
              <input
                type="text"
                value={role}
                onChange={e => setRole(e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Job Description *</label>
            <textarea
              rows={14}
              value={jdText}
              onChange={e => setJdText(e.target.value)}
              placeholder="Paste the full job description here…"
              className="w-full rounded-2xl px-4 py-3 text-sm outline-none resize-none leading-relaxed"
              style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
              onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
              onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !jdText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "#7C53E8", color: "#fff" }}
          >
            {isAnalyzing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing Job Description…</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Analyze JD</>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-5 animate-fadeIn">
          {/* Header summary */}
          <div className="p-5 rounded-2xl flex items-start gap-4" style={{ background: "#1A1A2E" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#C8F04D" }}>
              <Briefcase className="w-5 h-5" style={{ color: "#1A1A2E" }} />
            </div>
            <div>
              <h2 className="font-bold text-white">{role || "Role"}{company ? ` at ${company}` : ""}</h2>
              <p className="text-xs mt-1" style={{ color: "#8A8FA8" }}>Experience Level: <span className="font-semibold text-white">{analysis.experienceLevel}</span></p>
            </div>
          </div>

          {/* Required skills */}
          <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#9F1239" }}>
              <CheckCircle className="w-3.5 h-3.5" /> Required Skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {analysis.requiredSkills.map(s => (
                <span key={s} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#FFF1F2", color: "#9F1239" }}>{s}</span>
              ))}
            </div>
          </div>

          {/* Nice-to-have */}
          {analysis.niceToHaveSkills.length > 0 && (
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#3A6B00" }}>
                <Tag className="w-3.5 h-3.5" /> Nice-to-Have Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {analysis.niceToHaveSkills.map(s => (
                  <span key={s} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F0FDE4", color: "#3A6B00" }}>{s}</span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Key Responsibilities */}
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#9394A0" }}>Key Responsibilities</h3>
              <ul className="space-y-2">
                {analysis.keyResponsibilities.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm" style={{ color: "#5C5F72" }}>
                    <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: "#7C53E8" }} />
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            {/* Expected interview topics */}
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#9394A0" }}>Likely Interview Topics</h3>
              <ul className="space-y-2">
                {analysis.interviewTopics.map((t, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm" style={{ color: "#5C5F72" }}>
                    <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: "#C8F04D" }} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Cultural keywords */}
          {analysis.culturalKeywords.length > 0 && (
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#9394A0" }}>Culture & Values Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {analysis.culturalKeywords.map(k => (
                  <span key={k} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F5F5EF", color: "#5C5F72" }}>{k}</span>
                ))}
              </div>
            </div>
          )}

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            <a href="/match" className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm" style={{ background: "#7C53E8", color: "#fff" }}>
              Match Your Resume Against This JD →
            </a>
            <a href="/generate" className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm" style={{ background: "#C8F04D", color: "#1A1A2E" }}>
              Generate Interview Questions
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function generateMockJDAnalysis(text: string, role: string): JDAnalysis {
  const lower = text.toLowerCase();
  const requiredSkills: string[] = [];
  const allSkills = ["javascript", "typescript", "react", "node.js", "python", "java", "sql", "mongodb", "aws", "docker", "kubernetes", "git", "css", "html", "graphql", "rest", "redis"];
  allSkills.forEach(s => { if (lower.includes(s)) requiredSkills.push(s.charAt(0).toUpperCase() + s.slice(1)); });
  if (requiredSkills.length < 3) requiredSkills.push("JavaScript", "React", "REST APIs");

  return {
    requiredSkills: requiredSkills.slice(0, 6),
    niceToHaveSkills: ["GraphQL", "Redis", "CI/CD"],
    experienceLevel: lower.includes("senior") ? "Senior (5+ years)" : lower.includes("lead") ? "Lead / Principal" : lower.includes("junior") ? "Junior (0–2 years)" : "Mid-level (2–5 years)",
    keyResponsibilities: [
      `Design and build scalable ${role || "software"} systems`,
      "Collaborate with cross-functional teams on product features",
      "Participate in code reviews and architecture discussions",
      "Write clean, testable, well-documented code",
      "Mentor junior engineers and contribute to engineering culture",
    ],
    culturalKeywords: ["Ownership", "Innovation", "Collaboration", "Customer-first", "Continuous improvement"],
    interviewTopics: [
      "Data structures and algorithms (arrays, trees, graphs)",
      "System design (scalability, caching, load balancing)",
      "Behavioral questions using STAR method",
      `${requiredSkills[0] || "JavaScript"} deep-dive`,
      "API design and REST principles",
    ],
  };
}
