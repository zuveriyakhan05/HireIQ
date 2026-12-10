/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { GitCompare, Sparkles, Loader2, CheckCircle, AlertTriangle, RotateCcw, TrendingUp } from "lucide-react";
import { apiFetch } from "../api";

interface MatchResult {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  suggestedImprovements: string[];
  interviewProbability: string;
  tailoredTips: string[];
}

export default function ResumeJDMatch() {
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [isMatching, setIsMatching] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMatch = async () => {
    if (!resumeText.trim() || !jdText.trim()) {
      setError("Please provide both resume text and job description."); return;
    }
    setIsMatching(true); setError(null); setResult(null);

    try {
      const res = await apiFetch("/api/match/resume-jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jdText }),
      });
      if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Backend unavailable");
      const data = await res.json();
      setResult(data);
    } catch {
      setResult(generateMockMatch(resumeText, jdText));
    } finally {
      setIsMatching(false);
    }
  };

  const matchColor = (score: number) =>
    score >= 75 ? "#C8F04D" : score >= 50 ? "#7C53E8" : score >= 30 ? "#F59E0B" : "#EF4444";

  const probStyle: Record<string, { bg: string; color: string }> = {
    High:   { bg: "#F0FDE4", color: "#3A6B00" },
    Medium: { bg: "#EDE9FF", color: "#7C53E8" },
    Low:    { bg: "#FFF1F2", color: "#9F1239" },
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Resume–JD Match</h1>
          <p className="text-sm mt-1" style={{ color: "#9394A0" }}>Paste your resume and a job description to get an AI match score and tailored tips</p>
        </div>
        {result && (
          <button onClick={() => { setResult(null); setError(null); }} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl" style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#5C5F72" }}>
            <RotateCcw className="w-3.5 h-3.5" /> New Match
          </button>
        )}
      </div>

      {!result ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: "#5C5F72" }}>Your Resume</label>
              <textarea
                rows={14}
                value={resumeText}
                onChange={e => setResumeText(e.target.value)}
                placeholder="Paste your resume here…"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none resize-none leading-relaxed"
                style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: "#5C5F72" }}>Job Description</label>
              <textarea
                rows={14}
                value={jdText}
                onChange={e => setJdText(e.target.value)}
                placeholder="Paste the job description here…"
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none resize-none leading-relaxed"
                style={{ background: "#fff", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <button
            onClick={handleMatch}
            disabled={isMatching || !resumeText.trim() || !jdText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "#1A1A2E", color: "#C8F04D" }}
          >
            {isMatching ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing Match…</>
            ) : (
              <><GitCompare className="w-4 h-4" /> Calculate Match Score</>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-5 animate-fadeIn">
          {/* Score hero */}
          <div className="p-8 rounded-2xl flex flex-col items-center" style={{ background: "#1A1A2E" }}>
            <div className="relative w-32 h-32 mb-4">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#232340" strokeWidth="2.8" />
                <circle
                  cx="18" cy="18" r="15.9" fill="none"
                  stroke={matchColor(result.matchScore)}
                  strokeWidth="2.8"
                  strokeDasharray={`${result.matchScore} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-white">{result.matchScore}</span>
                <span className="text-xs" style={{ color: "#8A8FA8" }}>/ 100</span>
              </div>
            </div>
            <p className="text-white font-bold text-lg">Match Score</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1 rounded-full" style={probStyle[result.interviewProbability] ?? probStyle["Medium"]}>
                {result.interviewProbability} Interview Probability
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Matched skills */}
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#3A6B00" }}>
                <CheckCircle className="w-3.5 h-3.5" /> Matching Skills ({result.matchedSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.matchedSkills.map(s => (
                  <span key={s} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F0FDE4", color: "#3A6B00" }}>{s}</span>
                ))}
              </div>
            </div>

            {/* Missing skills */}
            <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: "#9F1239" }}>
                <AlertTriangle className="w-3.5 h-3.5" /> Missing Skills ({result.missingSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.missingSkills.map(s => (
                  <span key={s} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#FFF1F2", color: "#9F1239" }}>{s}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Tailored tips */}
          <div className="p-5 rounded-2xl" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h3 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2" style={{ color: "#9394A0" }}>
              <TrendingUp className="w-3.5 h-3.5" /> Tailored Improvement Tips
            </h3>
            <div className="space-y-3">
              {result.tailoredTips.map((tip, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5" style={{ background: "#EDE9FF", color: "#7C53E8" }}>{i + 1}</span>
                  <p className="text-sm" style={{ color: "#5C5F72" }}>{tip}</p>
                </div>
              ))}
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            <a href="/generate" className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm" style={{ background: "#7C53E8", color: "#fff" }}>
              <Sparkles className="w-4 h-4" /> Generate Targeted Interview Questions
            </a>
            <a href="/practice-plan" className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm" style={{ background: "#C8F04D", color: "#1A1A2E" }}>
              Build Practice Plan for Gaps
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function generateMockMatch(resume: string, jd: string): MatchResult {
  const rLower = resume.toLowerCase();
  const jLower = jd.toLowerCase();
  const allSkills = ["javascript", "typescript", "react", "node.js", "python", "java", "sql", "mongodb", "aws", "docker", "kubernetes", "css", "html", "graphql", "redis", "system design", "rest api"];
  const matched: string[] = [];
  const missing: string[] = [];
  allSkills.forEach(s => {
    const inJD = jLower.includes(s);
    const inResume = rLower.includes(s);
    if (inJD && inResume) matched.push(s.charAt(0).toUpperCase() + s.slice(1));
    else if (inJD && !inResume) missing.push(s.charAt(0).toUpperCase() + s.slice(1));
  });
  const score = Math.min(95, Math.max(20, Math.round((matched.length / Math.max(1, matched.length + missing.length)) * 100)));
  return {
    matchScore: score,
    matchedSkills: matched.slice(0, 8),
    missingSkills: missing.slice(0, 6),
    interviewProbability: score >= 70 ? "High" : score >= 45 ? "Medium" : "Low",
    suggestedImprovements: ["Add missing skills to a projects or certifications section", "Tailor your summary to match the JD language"],
    tailoredTips: [
      `Learn ${missing[0] || "System Design"} through hands-on projects or online courses.`,
      "Mirror the job description's keywords in your resume summary and experience bullets.",
      "Quantify achievements — use numbers and metrics that align with the role's KPIs.",
      missing.length > 2 ? `Focus on ${missing[1] || "the missing skills"} — this appears prominently in the JD.` : "Your skill coverage is solid; focus on showcasing real-world impact.",
      "Add a 'Relevant Projects' section if you have portfolio work matching the JD.",
    ],
  };
}
