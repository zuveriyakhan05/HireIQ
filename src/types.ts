/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = "recruiter" | "candidate";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export enum InterviewPhase {
  INTRODUCTION = "INTRODUCTION", // Phase 1: Clarifying requirements, edge constraints, asking questions
  CODING = "CODING",             // Phase 2: Writing core logic, explaining approach
  REFINEMENT = "REFINEMENT",     // Phase 3: Edge cases, complexity optimization, dry-running
  WRAP_UP = "WRAP_UP",           // Phase 4: Scaling, communication summary, final questions
}

export interface CodingChallenge {
  id: string;
  title: string;
  description: string;
  starterCode: string;
  solutionTemplate: string;
  language: "typescript" | "javascript" | "python" | "go" | "cpp";
  difficulty: "Easy" | "Medium" | "Hard";
  role: string; // e.g., Frontend, Backend, Fullstack, Mobile, DevOps
  expectedComplexity: {
    time: string;
    space: string;
  };
  hints: string[];
}

export interface ChatMessage {
  id: string;
  sender: "agent" | "candidate" | "system";
  text: string;
  timestamp: string;
  phase: InterviewPhase;
  audioUrl?: string; // If Gemini TTS was used
}

export interface CodeRevision {
  code: string;
  timestamp: string;
  phase: InterviewPhase;
}

export interface PerformanceScores {
  overall: number;       // 1-10
  problemSolving: number; // 1-10 (Algorithm choice, structure, edge cases)
  communication: number;  // 1-10 (Clarity, speed, explanations, structure)
  codeQuality: number;    // 1-10 (Readability, style, modern patterns)
  composure: number;      // 1-10 (Confidence, adaptability to hints)
}

export interface DetailedCritique {
  category: "problem_solving" | "communication" | "code_quality" | "composure";
  score: number;
  title: string;
  positiveFeedback: string;
  areasToImprove: string;
}

export interface InterviewEvaluation {
  scores: PerformanceScores;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  verdict: "Strong Hire" | "Hire" | "No Hire" | "Strong No Hire";
  detailedCritiques: DetailedCritique[];
  suggestedLevel: string; // e.g. L3 Junior, L4 Mid, L5 Senior
}

export interface InterviewSession {
  id: string;
  candidateName: string;
  candidateEmail: string;
  challengeId: string;
  challengeTitle: string;
  challengeDescription?: string;
  role: string;
  language: string;
  difficulty: string;
  status: "pending" | "ongoing" | "completed" | "failed";
  currentPhase: InterviewPhase;
  chatHistory: ChatMessage[];
  codeHistory: CodeRevision[];
  currentCode: string;
  startedAt: string;
  completedAt?: string;
  evaluation?: InterviewEvaluation;
}
