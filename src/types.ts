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

export type InterviewType =
  | "coding"
  | "behavioral"
  | "system_design"
  | "voice"
  | "mock"
  | "company_role";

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
  // Extended fields for company/role specific
  company?: string;
  interviewType?: InterviewType;
  tags?: string[];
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
  interviewType?: InterviewType;
  company?: string;
  status: "pending" | "ongoing" | "completed" | "failed";
  currentPhase: InterviewPhase;
  chatHistory: ChatMessage[];
  codeHistory: CodeRevision[];
  currentCode: string;
  startedAt: string;
  completedAt?: string;
  evaluation?: InterviewEvaluation;
}

// ─────────────────────────────────────────────────────────────
//  NEW TYPES FOR CAREER COACH MODULES
// ─────────────────────────────────────────────────────────────

/** Resume uploaded/pasted by the candidate */
export interface Resume {
  id: string;
  userId: string;
  rawText: string;
  fileName?: string;
  uploadedAt: string;
  analysis?: ResumeAnalysis;
}

export interface ResumeAnalysis {
  skills: string[];
  experience: string[];       // extracted experience bullets
  education: string[];
  suggestedRoles: string[];
  strengthAreas: string[];
  gapAreas: string[];
  overallScore: number;        // 1-10
  summary: string;
  improvementTips: string[];
}

/** Job description pasted by the candidate */
export interface JobDescription {
  id: string;
  userId: string;
  company: string;
  role: string;
  rawText: string;
  createdAt: string;
  analysis?: JDAnalysis;
}

export interface JDAnalysis {
  requiredSkills: string[];
  niceToHaveSkills: string[];
  experienceLevel: string;
  keyResponsibilities: string[];
  culturalKeywords: string[];
  interviewTopics: string[];
}

/** Result of matching resume against a job description */
export interface ResumeJDMatch {
  id: string;
  userId: string;
  resumeId: string;
  jdId: string;
  createdAt: string;
  matchScore: number;          // 0-100
  matchedSkills: string[];
  missingSkills: string[];
  suggestedImprovements: string[];
  interviewProbability: string;  // e.g. "High", "Medium", "Low"
  tailoredTips: string[];
}

/** A single weakness entry tracked over sessions */
export interface WeaknessEntry {
  id: string;
  userId: string;
  category: "problem_solving" | "communication" | "code_quality" | "composure" | "system_design" | "behavioral";
  description: string;
  occurrenceCount: number;
  lastSeen: string;
  relatedSessionIds: string[];
  improvementStatus: "not_started" | "in_progress" | "resolved";
}

/** Aggregated analytics for a user */
export interface AnalyticsSummary {
  userId: string;
  totalSessions: number;
  completedSessions: number;
  averageScores: PerformanceScores;
  scoreHistory: Array<{
    date: string;
    sessionId: string;
    scores: PerformanceScores;
  }>;
  topStrengths: string[];
  topWeaknesses: string[];
  verdictBreakdown: Record<string, number>;
  weeklyProgress: Array<{ week: string; avgScore: number }>;
}

/** AI-generated personalized practice plan */
export interface PracticePlan {
  id: string;
  userId: string;
  generatedAt: string;
  targetRole: string;
  targetCompany?: string;
  weeklyGoals: Array<{
    week: number;
    focus: string;
    tasks: string[];
    estimatedHours: number;
  }>;
  priorityTopics: string[];
  recommendedChallenges: string[];
  readinessScore: number;    // 0-100
  estimatedReadyDate: string;
}

/** AI Readiness Score — composite metric */
export interface ReadinessScore {
  overall: number;           // 0-100
  breakdown: {
    technicalSkills: number;
    communicationSkills: number;
    problemSolving: number;
    systemDesign: number;
    behavioralReadiness: number;
  };
  badge: "Not Ready" | "Developing" | "Interview Ready" | "Top Candidate";
  lastCalculated: string;
  improvementAreas: string[];
}

/** Generated personalized interview questions */
export interface GeneratedQuestion {
  id: string;
  type: "technical" | "behavioral" | "system_design" | "coding";
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  sampleAnswer?: string;
  followUpQuestions?: string[];
}

export interface PersonalizedInterview {
  id: string;
  userId: string;
  resumeId?: string;
  jdId?: string;
  targetRole: string;
  targetCompany?: string;
  generatedAt: string;
  questions: GeneratedQuestion[];
}

/** Communication analysis from voice interview */
export interface CommunicationAnalysis {
  sessionId: string;
  speakingPace: "too_slow" | "optimal" | "too_fast";
  fillerWordCount: number;
  fillerWords: string[];
  clarityScore: number;      // 1-10
  confidenceScore: number;   // 1-10
  structureScore: number;    // 1-10 (STAR method, etc.)
  suggestions: string[];
}

/** Supported languages for i18n */
export type SupportedLanguage = "en" | "es" | "fr" | "de" | "pt" | "zh" | "ja" | "ko";
