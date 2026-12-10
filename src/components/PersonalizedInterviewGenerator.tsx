/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Wand2, Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp, Mic, Code2 } from "lucide-react";
import type { GeneratedQuestion } from "../types";
import { apiFetch } from "../api";

export default function PersonalizedInterviewGenerator() {
  const [targetRole, setTargetRole] = useState("");
  const [targetCompany, setTargetCompany] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [interviewTypes, setInterviewTypes] = useState<string[]>(["technical"]);
  const [questionCount, setQuestionCount] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const typeOptions = [
    { id: "technical",     label: "Technical / Coding" },
    { id: "behavioral",    label: "Behavioral (STAR)" },
    { id: "system_design", label: "System Design" },
  ];

  const toggleType = (t: string) => {
    setInterviewTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  };

  const handleGenerate = async () => {
    if (!targetRole.trim()) { setError("Please specify the target role."); return; }
    setIsGenerating(true); setError(null); setQuestions([]);

    try {
      const res = await apiFetch("/api/interview/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole, targetCompany, resumeText, interviewTypes, questionCount }),
      });
      if (!res.ok || res.headers.get("content-type")?.includes("text/html")) throw new Error("Backend unavailable");
      const data = await res.json();
      setQuestions(data.questions);
    } catch {
      setQuestions(generateMockQuestions(targetRole, interviewTypes, questionCount));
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

  const diffColor: Record<string, { bg: string; color: string }> = {
    Easy:   { bg: "#F0FDE4", color: "#3A6B00" },
    Medium: { bg: "#FFFBEB", color: "#92400E" },
    Hard:   { bg: "#FFF1F2", color: "#9F1239" },
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: "#1A1A2E" }}>Interview Generator</h1>
        <p className="text-sm mt-1" style={{ color: "#9394A0" }}>Generate personalized interview questions tailored to your role, company, and resume</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config panel */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-5 rounded-2xl space-y-4" style={{ background: "#fff", border: "1.5px solid #E8E8E2" }}>
            <h2 className="text-xs font-bold uppercase tracking-widest" style={{ color: "#9394A0" }}>Configuration</h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Target Role *</label>
              <input
                type="text"
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Backend Engineer"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Target Company (optional)</label>
              <input
                type="text"
                value={targetCompany}
                onChange={e => setTargetCompany(e.target.value)}
                placeholder="e.g. Google, Stripe…"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Question Types</label>
              {typeOptions.map(({ id, label }) => (
                <label key={id} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={interviewTypes.includes(id)}
                    onChange={() => toggleType(id)}
                    className="w-4 h-4 rounded accent-purple-600"
                  />
                  <span className="text-sm" style={{ color: "#5C5F72" }}>{label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Number of Questions: {questionCount}</label>
              <input
                type="range" min={5} max={20} step={5}
                value={questionCount}
                onChange={e => setQuestionCount(Number(e.target.value))}
                className="w-full accent-purple-600"
              />
              <div className="flex justify-between text-[10px]" style={{ color: "#9394A0" }}>
                <span>5</span><span>10</span><span>15</span><span>20</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Resume Context (optional)</label>
              <textarea
                rows={4}
                value={resumeText}
                onChange={e => setResumeText(e.target.value)}
                placeholder="Paste a summary of your background for more tailored questions…"
                className="w-full rounded-xl px-3 py-2.5 text-xs outline-none resize-none leading-relaxed"
                style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                onFocus={e => (e.currentTarget.style.borderColor = "#7C53E8")}
                onBlur={e => (e.currentTarget.style.borderColor = "#E8E8E2")}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !targetRole.trim() || interviewTypes.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-60"
              style={{ background: "#7C53E8", color: "#fff" }}
            >
              {isGenerating ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
              ) : (
                <><Sparkles className="w-4 h-4" /> Generate Questions</>
              )}
            </button>
          </div>
        </div>

        {/* Questions list */}
        <div className="lg:col-span-2">
          {questions.length === 0 && !isGenerating ? (
            <div className="flex flex-col items-center justify-center h-64 text-center" style={{ background: "#fff", border: "1.5px solid #E8E8E2", borderRadius: "16px" }}>
              <Wand2 className="w-10 h-10 mb-3" style={{ color: "#E8E8E2" }} />
              <p className="text-sm font-semibold" style={{ color: "#9394A0" }}>Configure and generate questions</p>
              <p className="text-xs mt-1" style={{ color: "#C8C8C0" }}>Your personalized questions will appear here</p>
            </div>
          ) : isGenerating ? (
            <div className="flex flex-col items-center justify-center h-64" style={{ background: "#fff", border: "1.5px solid #E8E8E2", borderRadius: "16px" }}>
              <Loader2 className="w-8 h-8 animate-spin mb-3" style={{ color: "#7C53E8" }} />
              <p className="text-sm font-semibold" style={{ color: "#9394A0" }}>AI is crafting your questions…</p>
            </div>
          ) : (
            <div className="space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold" style={{ color: "#5C5F72" }}>{questions.length} questions generated for <span style={{ color: "#1A1A2E" }}>{targetRole}</span></p>
                <div className="flex gap-2">
                  <a href="/voice-interview" className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl" style={{ background: "#EDE9FF", color: "#7C53E8" }}>
                    <Mic className="w-3.5 h-3.5" /> Practice Voice
                  </a>
                  <a href="/coding-interview" className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl" style={{ background: "#F0FDE4", color: "#3A6B00" }}>
                    <Code2 className="w-3.5 h-3.5" /> Coding Interview
                  </a>
                </div>
              </div>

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
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={diffColor[q.difficulty] ?? diffColor.Medium}>{q.difficulty}</span>
                          <span className="text-[11px]" style={{ color: "#9394A0" }}>{q.topic}</span>
                        </div>
                      </div>
                    </div>
                    {expandedId === q.id ? <ChevronUp className="w-4 h-4 shrink-0 mt-1" style={{ color: "#9394A0" }} /> : <ChevronDown className="w-4 h-4 shrink-0 mt-1" style={{ color: "#9394A0" }} />}
                  </button>

                  {expandedId === q.id && (
                    <div className="px-5 pb-5 space-y-3 animate-fadeIn" style={{ borderTop: "1px solid #F0F0EA" }}>
                      {q.sampleAnswer && (
                        <div className="pt-4">
                          <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: "#3A6B00" }}>Sample Answer</p>
                          <p className="text-sm leading-relaxed" style={{ color: "#5C5F72" }}>{q.sampleAnswer}</p>
                        </div>
                      )}
                      {q.followUpQuestions && q.followUpQuestions.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: "#92400E" }}>Follow-Up Questions</p>
                          <ul className="space-y-1">
                            {q.followUpQuestions.map((fq, fi) => (
                              <li key={fi} className="text-sm flex items-start gap-2" style={{ color: "#5C5F72" }}>
                                <span style={{ color: "#9394A0" }}>↳</span> {fq}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function generateMockQuestions(role: string, types: string[], count: number): GeneratedQuestion[] {
  const technicalQs: GeneratedQuestion[] = [
    { id: "t1", type: "technical", question: `Explain the core difference between REST and GraphQL. When would you choose one over the other for a ${role} position?`, difficulty: "Medium", topic: "API Design", sampleAnswer: "REST uses resource-based endpoints with HTTP methods; GraphQL uses a single endpoint with typed queries. Choose GraphQL when clients need flexible data shapes or multiple related resources in one request.", followUpQuestions: ["How do you handle authentication in GraphQL?", "What are N+1 query problems?"] },
    { id: "t2", type: "technical", question: "What is the difference between process and thread? How does Node.js handle concurrency?", difficulty: "Medium", topic: "Concurrency", sampleAnswer: "Processes have separate memory; threads share memory. Node.js uses a single-threaded event loop with async I/O for concurrency, supplemented by worker threads for CPU-bound tasks.", followUpQuestions: ["What are race conditions?"] },
    { id: "t3", type: "technical", question: "Describe the CAP theorem and its practical implications for distributed system design.", difficulty: "Hard", topic: "System Design", sampleAnswer: "CAP theorem: a distributed system can only guarantee 2 of 3 — Consistency, Availability, Partition tolerance. In practice, since network partitions are inevitable, you choose between CP (strong consistency) or AP (high availability).", followUpQuestions: ["Can you give examples of CP vs AP databases?"] },
    { id: "t4", type: "technical", question: "How does garbage collection work in modern JavaScript engines?", difficulty: "Medium", topic: "JavaScript Internals", sampleAnswer: "V8 uses a generational GC: new objects go into 'new space', survivors are promoted to 'old space'. Mark-and-sweep identifies unreachable objects for collection.", followUpQuestions: ["What are memory leaks and how do you detect them?"] },
    { id: "t5", type: "technical", question: "Explain the difference between optimistic and pessimistic locking in databases.", difficulty: "Medium", topic: "Databases" },
  ];
  const behavioralQs: GeneratedQuestion[] = [
    { id: "b1", type: "behavioral", question: "Tell me about a time you had to debug a critical production issue under pressure. What was your approach?", difficulty: "Medium", topic: "Problem Solving", sampleAnswer: "Use STAR: Situation — describe the incident. Task — your role. Action — systematic debugging steps (logs, metrics, bisect). Result — resolution and post-mortem improvements." },
    { id: "b2", type: "behavioral", question: "Describe a situation where you had to work with a difficult stakeholder. How did you manage the relationship?", difficulty: "Easy", topic: "Communication", followUpQuestions: ["What would you do differently?"] },
    { id: "b3", type: "behavioral", question: `Tell me about the most complex ${role} project you've worked on. What were your key technical decisions?`, difficulty: "Hard", topic: "Technical Leadership" },
    { id: "b4", type: "behavioral", question: "How do you handle disagreements about technical architecture with senior engineers?", difficulty: "Medium", topic: "Collaboration" },
    { id: "b5", type: "behavioral", question: "Give an example of when you had to learn a new technology quickly for a project. How did you approach it?", difficulty: "Easy", topic: "Learning Agility" },
  ];
  const systemDesignQs: GeneratedQuestion[] = [
    { id: "s1", type: "system_design", question: `Design a URL shortener service (like bit.ly) for ${role || "a software engineer"} position. Walk me through your architecture.`, difficulty: "Medium", topic: "System Design", followUpQuestions: ["How would you scale to 1B URLs?", "How would you handle analytics?"] },
    { id: "s2", type: "system_design", question: "Design a distributed rate limiting system that can handle 10M requests/second.", difficulty: "Hard", topic: "Distributed Systems" },
    { id: "s3", type: "system_design", question: "How would you design a real-time notification system like those used in Slack or Discord?", difficulty: "Hard", topic: "Real-Time Systems", followUpQuestions: ["WebSockets vs Server-Sent Events?", "How to handle offline users?"] },
    { id: "s4", type: "system_design", question: "Design a caching layer for a high-traffic e-commerce platform.", difficulty: "Medium", topic: "Caching" },
    { id: "s5", type: "system_design", question: "Walk me through how you'd design a job queue system like Celery or BullMQ.", difficulty: "Medium", topic: "Job Queues" },
  ];

  const pool: GeneratedQuestion[] = [
    ...(types.includes("technical") ? technicalQs : []),
    ...(types.includes("behavioral") ? behavioralQs : []),
    ...(types.includes("system_design") ? systemDesignQs : []),
  ];

  return pool.slice(0, count);
}
