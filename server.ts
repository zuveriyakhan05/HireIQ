/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { z } from "zod";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

if (process.env.NODE_ENV === "production" && (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32)) {
  throw new Error("AUTH_SECRET must contain at least 32 characters in production.");
}

// Enable JSON parse middleware
app.use(express.json({ limit: "1mb" }));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      scriptSrc: isProduction
        ? ["'self'"]
        : ["'self'", "'unsafe-inline'"],
      connectSrc: isProduction
        ? ["'self'"]
        : ["'self'", "ws://localhost:*", "ws://127.0.0.1:*"],
    },
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map(value => value.trim()) : false,
  credentials: true,
}));
app.use(rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
}));
const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

// Set up data directory for JSON persistence
// Store data outside the src tree so Vite's file watcher never picks up writes
// and causes infinite page reloads.
const DATA_DIR = path.join(process.cwd(), ".data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Migrate any existing data/sessions.json → .data/ on first run
const legacyDir = path.join(process.cwd(), "data");
for (const file of ["sessions.json", "templates.json", "users.json", "tokens.json"]) {
  const legacy = path.join(legacyDir, file);
  const next   = path.join(DATA_DIR, file);
  if (fs.existsSync(legacy) && !fs.existsSync(next)) {
    fs.copyFileSync(legacy, next);
  }
}

const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");
const TEMPLATES_FILE = path.join(DATA_DIR, "templates.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const TOKENS_FILE = path.join(DATA_DIR, "tokens.json");

// Helper to safely read files
function readJSONFile<T>(filePath: string, defaultVal: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(data) as T;
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return defaultVal;
}

// Helper to safely write files
function writeJSONFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

// Initialize default templates if not exists
const DEFAULT_CHALLENGES = [
  {
    id: "challenge-1",
    title: "Reverse a Linked List",
    description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample 1:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]\n\nConstraints:\n- The number of nodes in the list is the range [0, 5000].\n- -5000 <= Node.val <= 5000",
    starterCode: `/**\n * Definition for singly-linked list.\n * class ListNode {\n *     val: number\n *     next: ListNode | null\n *     constructor(val?: number, next?: ListNode | null) {\n *         this.val = (val===undefined ? 0 : val)\n *         this.next = (next===undefined ? null : next)\n *     }\n * }\n */\n\nfunction reverseList(head: ListNode | null): ListNode | null {\n    // Write your code here\n    return null;\n}`,
    solutionTemplate: `function reverseList(head: ListNode | null): ListNode | null {\n    let prev = null;\n    let curr = head;\n    while (curr !== null) {\n        let nextTemp = curr.next;\n        curr.next = prev;\n        prev = curr;\n        curr = nextTemp;\n    }\n    return prev;\n}`,
    language: "typescript",
    difficulty: "Medium",
    role: "Backend Engineer",
    expectedComplexity: {
      time: "O(n)",
      space: "O(1)"
    },
    hints: [
      "Try using an iterative approach with three pointers: prev, curr, and next.",
      "As you traverse the list, change the current node's next pointer to point to the previous node."
    ]
  },
  {
    id: "challenge-2",
    title: "Implement Debounce",
    description: "Implement a debounce function that delays invoking a given function until after 'wait' milliseconds have elapsed since the last time the debounced function was invoked.\n\nExample:\nconst debouncedLog = debounce(console.log, 1000);\ndebouncedLog('Hello'); // Debounced...\ndebouncedLog('World'); // Invoked with 'World' after 1 second (if no other calls happen)",
    starterCode: `function debounce<T extends (...args: any[]) => void>(\n    func: T, \n    wait: number\n): (...args: Parameters<T>) => void {\n    // Write your debounce implementation here\n    return (...args: Parameters<T>) => {};\n}`,
    solutionTemplate: `function debounce<T extends (...args: any[]) => void>(\n    func: T, \n    wait: number\n): (...args: Parameters<T>) => void {\n    let timeoutId: ReturnType<typeof setTimeout> | null = null;\n    return (...args: Parameters<T>) => {\n        if (timeoutId) {\n            clearTimeout(timeoutId);\n        }\n        timeoutId = setTimeout(() => {\n            func(...args);\n        }, wait);\n    };\n}`,
    language: "typescript",
    difficulty: "Medium",
    role: "Frontend Engineer",
    expectedComplexity: {
      time: "O(1)",
      space: "O(1)"
    },
    hints: [
      "You need to store a reference to the active timer using closure.",
      "Every time the returned function is called, clear the previous timer and start a new one."
    ]
  },
  {
    id: "challenge-3",
    title: "LRU Cache",
    description: "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache.\n\nImplement the LRUCache class:\n- LRUCache(capacity) Initialize the LRU cache with positive size capacity.\n- get(key) Return the value of the key if the key exists, otherwise return -1.\n- put(key, value) Update the value of the key if the key exists. Otherwise, add the key-value pair to the cache. If the number of keys exceeds the capacity from this operation, evict the least recently used key.\n\nConstraints:\n- Both get and put should run in O(1) average time complexity.",
    starterCode: `class LRUCache {\n    private capacity: number;\n\n    constructor(capacity: number) {\n        this.capacity = capacity;\n    }\n\n    get(key: number): number {\n        // Write code here\n        return -1;\n    }\n\n    put(key: number, value: number): void {\n        // Write code here\n    }\n}`,
    solutionTemplate: `class LRUCache {\n    private capacity: number;\n    private cache: Map<number, number>;\n\n    constructor(capacity: number) {\n        this.capacity = capacity;\n        this.cache = new Map();\n    }\n\n    get(key: number): number {\n        if (!this.cache.has(key)) return -1;\n        const val = this.cache.get(key)!;\n        this.cache.delete(key);\n        this.cache.set(key, val);\n        return val;\n    }\n\n    put(key: number, value: number): void {\n        if (this.cache.has(key)) {\n            this.cache.delete(key);\n        } else if (this.cache.size >= this.capacity) {\n            const firstKey = this.cache.keys().next().value;\n            if (firstKey !== undefined) this.cache.delete(firstKey);\n        }\n        this.cache.set(key, value);\n    }\n}`,
    language: "typescript",
    difficulty: "Hard",
    role: "Backend Engineer",
    expectedComplexity: {
      time: "O(1)",
      space: "O(capacity)"
    },
    hints: [
      "In JavaScript/TypeScript, a Map object remembers the original insertion order of the keys. We can exploit this to implement O(1) LRU evicted keys.",
      "When a key is accessed (get) or updated (put), delete it and re-insert it so it moves to the end of the insertion order."
    ]
  },
  {
    id: "challenge-4",
    title: "Merge Intervals",
    description: "Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.\n\nExample 1:\nInput: intervals = [[1,3],[2,6],[8,10],[15,18]]\nOutput: [[1,6],[8,10],[15,18]]\nExplanation: Since intervals [1,3] and [2,6] overlap, merge them into [1,6].",
    starterCode: `function mergeIntervals(intervals: number[][]): number[][] {\n    // Write your code here\n    return [];\n}`,
    solutionTemplate: `function mergeIntervals(intervals: number[][]): number[][] {\n    if (intervals.length <= 1) return intervals;\n    intervals.sort((a, b) => a[0] - b[0]);\n    const merged: number[][] = [intervals[0]];\n    for (let i = 1; i < intervals.length; i++) {\n        const current = intervals[i];\n        const lastMerged = merged[merged.length - 1];\n        if (current[0] <= lastMerged[1]) {\n            lastMerged[1] = Math.max(lastMerged[1], current[1]);\n        } else {\n            merged.push(current);\n        }\n    }\n    return merged;\n}`,
    language: "typescript",
    difficulty: "Medium",
    role: "Fullstack Engineer",
    expectedComplexity: {
      time: "O(n log n)",
      space: "O(n)"
    },
    hints: [
      "Sorting the intervals by their start times first makes it much simpler to find overlapping segments.",
      "Once sorted, we can iterate through and compare the current interval's start with the end of the last merged interval."
    ]
  }
];

if (!fs.existsSync(TEMPLATES_FILE)) {
  writeJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
}

// Lazy initialization of Gemini API Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined in your environment variables. Please configure it in Settings > Secrets.");
    }
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// ---------------- AUTH HELPERS ----------------

const AUTH_SECRET = process.env.AUTH_SECRET ?? "hire-iq-local-development-secret-change-me";

/** PBKDF2 password hashing (sync-wrapped via crypto) */
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 100_000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  try {
  const attempt = crypto.pbkdf2Sync(password, salt, 100_000, 64, "sha512").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(attempt, "hex"), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

/** Simple HMAC-SHA256 token — payload.userId + expiry signed with AUTH_SECRET */
function generateToken(userId: string): string {
  const payload = { userId, jti: crypto.randomBytes(16).toString("hex"), exp: Date.now() + 7 * 24 * 60 * 60 * 1000 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): { userId: string; jti: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    if (!data || !sig) return null;
    const expected = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
    const sigBuffer = Buffer.from(sig, "base64url");
    const expectedBuffer = Buffer.from(expected, "base64url");
    if (sigBuffer.length !== expectedBuffer.length) return null;
    if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) return null;
    const payload = JSON.parse(Buffer.from(data, "base64url").toString());
    if (!payload.userId || !payload.jti || Date.now() > payload.exp) return null;
    const revoked: string[] = readJSONFile(TOKENS_FILE, []);
    if (revoked.includes(payload.jti)) return null;
    return { userId: payload.userId, jti: payload.jti };
  } catch {
    return null;
  }
}

/** Express middleware: attaches req.user if a valid Bearer token is present */
function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentication required." });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: "Invalid or expired token." });
  const users: any[] = readJSONFile(USERS_FILE, []);
  const user = users.find((u: any) => u.id === decoded.userId);
  if (!user) return res.status(401).json({ error: "User not found." });
  (req as any).user = user;
  next();
}

function requireRole(role: string) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user;
    if (!user || user.role !== role) {
      return res.status(403).json({ error: "Insufficient permissions." });
    }
    next();
  };
}

function canAccessSession(req: express.Request, session: any): boolean {
  const user = (req as any).user;
  if (!user) return false;
  if (user.role === "recruiter") return true;
  return session.candidateId === user.id || session.candidateEmail?.toLowerCase() === user.email.toLowerCase();
}

// ---------------- API ENDPOINTS ----------------

// ---- Auth endpoints ----

/** POST /api/auth/register */
app.post("/api/auth/register", authLimiter, (req, res) => {
  const registrationSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    password: z.string().min(12).max(128),
    role: z.enum(["recruiter", "candidate"]),
  });
  const parsed = registrationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid registration details.", details: parsed.error.flatten().fieldErrors });
  }
  const { name, email, password, role } = parsed.data;

  const users: any[] = readJSONFile(USERS_FILE, []);
  if (users.find((u: any) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: "An account with that email already exists." });
  }

  const newUser = {
    id: `user-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  writeJSONFile(USERS_FILE, users);

  const token = generateToken(newUser.id);
  const { passwordHash: _ph, ...publicUser } = newUser;
  return res.status(201).json({ token, user: publicUser });
});

/** POST /api/auth/login */
app.post("/api/auth/login", authLimiter, (req, res) => {
  const loginSchema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(128),
  });
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid email or password." });
  }
  const { email, password } = parsed.data;

  const users: any[] = readJSONFile(USERS_FILE, []);
  const user = users.find((u: any) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const token = generateToken(user.id);
  const { passwordHash: _ph, ...publicUser } = user;
  return res.json({ token, user: publicUser });
});

/** GET /api/auth/me — validate stored token and return the current user */
app.get("/api/auth/me", requireAuth, (req, res) => {
  const { passwordHash: _ph, ...publicUser } = (req as any).user;
  return res.json({ user: publicUser });
});

/** POST /api/auth/logout — client-side token drop; endpoint for completeness */
app.post("/api/auth/logout", requireAuth, (req, res) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = verifyToken(token);
  if (payload?.jti) {
    const revoked: string[] = readJSONFile(TOKENS_FILE, []);
    if (!revoked.includes(payload.jti)) {
      revoked.push(payload.jti);
      writeJSONFile(TOKENS_FILE, revoked);
    }
  }
  return res.json({ message: "Logged out successfully." });
});

// Get all challenge templates
app.get("/api/templates", (req, res) => {
  const templates = readJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
  res.json(templates);
});

// Generate dynamic challenge template using Gemini AI
app.post("/api/templates/generate", requireAuth, requireRole("recruiter"), async (req, res) => {
  const { topic, language = "typescript" } = req.body;
  if (!topic) {
    return res.status(400).json({ error: "Missing topic for custom challenge generation." });
  }

  try {
    const ai = getGeminiClient();

    const systemPrompt = `You are an expert technical interviewer. Generate a comprehensive, professional, software engineering coding challenge template based on the user's requested topic/technology: "${topic}".
The target coding language is: "${language}".

Generate high-quality starter code and solution implementation.
Starter code must provide the necessary function signature and clean starter structures.
The reference solution must be correct, fully implemented, and clean.

You MUST respond in strict JSON matching the specified schema.`;

    const userPrompt = `Generate a coding challenge template for topic: "${topic}". Language: "${language}".`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A concise and professional title for the coding challenge, e.g., 'Reverse a Linked List' or 'Implement Debounce'." },
            description: { type: Type.STRING, description: "A detailed description of the problem, including clear input/output specifications, examples, constraints, and assumptions." },
            starterCode: { type: Type.STRING, description: "Starter code template for the candidate to fill in, containing the function signature and any necessary setup comments." },
            solutionTemplate: { type: Type.STRING, description: "A complete, correct, reference solution implementation in the target language." },
            role: { type: Type.STRING, description: "Suggests the candidate role this problem is best suited for (e.g. 'Frontend Engineer', 'Backend Engineer', 'Fullstack Engineer', 'Data Engineer')." },
            difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"], description: "The difficulty level of the challenge." },
            expectedComplexity: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING, description: "The expected optimal time complexity, e.g., 'O(n)' or 'O(log n)'." },
                space: { type: Type.STRING, description: "The expected optimal space complexity, e.g., 'O(1)' or 'O(n)'." }
              },
              required: ["time", "space"]
            },
            hints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 sequential hints to guide a candidate who gets stuck during the interview."
            }
          },
          required: ["title", "description", "starterCode", "solutionTemplate", "role", "difficulty", "expectedComplexity", "hints"]
        }
      }
    });

    const challengeData = JSON.parse(response.text.trim());
    
    // Save generated template to templates.json
    const templates = readJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
    const newTemplate = {
      id: `challenge-generated-${Date.now()}`,
      title: challengeData.title,
      description: challengeData.description,
      starterCode: challengeData.starterCode,
      solutionTemplate: challengeData.solutionTemplate,
      language: language,
      difficulty: challengeData.difficulty || "Medium",
      role: challengeData.role || "Software Engineer",
      expectedComplexity: challengeData.expectedComplexity || { time: "O(n)", space: "O(n)" },
      hints: challengeData.hints || ["Think about basic data structures."]
    };

    templates.push(newTemplate);
    writeJSONFile(TEMPLATES_FILE, templates);
    res.json(newTemplate);
  } catch (err: any) {
    console.error("Failed to generate challenge using Gemini:", err);
    res.status(500).json({ error: `Gemini generation failed: ${err.message || err}` });
  }
});

// Create/Edit templates
app.post("/api/templates", requireAuth, requireRole("recruiter"), (req, res) => {
  const templates = readJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
  const newTemplate = {
    id: `challenge-${Date.now()}`,
    ...req.body
  };
  templates.push(newTemplate);
  writeJSONFile(TEMPLATES_FILE, templates);
  res.json(newTemplate);
});

// Get all interview sessions
app.get("/api/sessions", requireAuth, (req, res) => {
  const sessions = readJSONFile(SESSIONS_FILE, []);
  const user = (req as any).user;
  const visible = user.role === "recruiter"
    ? sessions
    : sessions.filter((session: any) => session.candidateId === user.id || session.candidateEmail?.toLowerCase() === user.email.toLowerCase());
  res.json(visible);
});

// Start a new session
app.post("/api/sessions/start", requireAuth, (req, res) => {
  const { candidateName, candidateEmail, challengeId } = req.body;
  if (!candidateName || !candidateEmail || !challengeId) {
    return res.status(400).json({ error: "Missing required candidate fields." });
  }

  const templates = readJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
  const challenge = templates.find(t => t.id === challengeId);
  if (!challenge) {
    return res.status(404).json({ error: "Coding challenge not found." });
  }

  const user = (req as any).user;
  if (user.role === "candidate" && candidateEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    return res.status(403).json({ error: "Candidates can only start sessions for their own account." });
  }

  const sessions = readJSONFile<any[]>(SESSIONS_FILE, []);
  
  const newSession = {
    id: `session-${Date.now()}`,
    candidateId: user.role === "candidate" ? user.id : undefined,
    candidateName,
    candidateEmail,
    challengeId,
    challengeTitle: challenge.title,
    challengeDescription: challenge.description,
    role: challenge.role,
    language: challenge.language,
    difficulty: challenge.difficulty,
    status: "ongoing",
    currentPhase: "INTRODUCTION",
    currentCode: challenge.starterCode,
    startedAt: new Date().toISOString(),
    chatHistory: [
      {
        id: "msg-init",
        sender: "system",
        text: `Screening started for ${candidateName} (${challenge.role}). Challenge: "${challenge.title}"`,
        timestamp: new Date().toISOString(),
        phase: "INTRODUCTION"
      },
      {
        id: "msg-agent-greet",
        sender: "agent",
        text: `Hello ${candidateName}! Welcome to your technical screening today. I will be your interviewer. We are evaluating your problem-solving process and coding skills. Today, we'll work on a problem called "${challenge.title}". Take a moment to read the description in your editor workspace. To start, how would you describe your initial understanding of this problem, and are there any clarifying questions you would like to ask before writing any code?`,
        timestamp: new Date().toISOString(),
        phase: "INTRODUCTION"
      }
    ],
    codeHistory: [
      {
        code: challenge.starterCode,
        timestamp: new Date().toISOString(),
        phase: "INTRODUCTION"
      }
    ]
  };

  sessions.unshift(newSession);
  writeJSONFile(SESSIONS_FILE, sessions);
  res.json(newSession);
});

// Get a single session details
app.get("/api/sessions/:id", requireAuth, (req, res) => {
  const sessions = readJSONFile<any[]>(SESSIONS_FILE, []);
  const session = sessions.find(s => s.id === req.params.id);
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }
  if (!canAccessSession(req, session)) {
    return res.status(403).json({ error: "Access denied." });
  }
  res.json(session);
});

// Update current code revision
app.post("/api/sessions/:id/code", requireAuth, (req, res) => {
  const { code, phase } = req.body;
  const sessions = readJSONFile<any[]>(SESSIONS_FILE, []);
  const idx = sessions.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Session not found." });
  }
  if (!canAccessSession(req, sessions[idx])) {
    return res.status(403).json({ error: "Access denied." });
  }

  sessions[idx].currentCode = code;
  sessions[idx].codeHistory.push({
    code,
    timestamp: new Date().toISOString(),
    phase: phase || sessions[idx].currentPhase
  });

  writeJSONFile(SESSIONS_FILE, sessions);
  res.json({ success: true });
});

// Code execution is intentionally disabled unless a separate trusted sandbox service is configured.
app.post("/api/code/run", requireAuth, async (req, res) => {
  const schema = z.object({
    code: z.string().min(1).max(50_000),
    language: z.enum(["javascript", "typescript", "python", "cpp"]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid code execution request.", details: parsed.error.flatten().fieldErrors });
  }

  const sandboxUrl = process.env.SANDBOX_EXECUTION_URL;
  if (!sandboxUrl) {
    return res.status(503).json({
      success: false,
      output: "Code execution is unavailable. Configure SANDBOX_EXECUTION_URL to enable isolated JavaScript, Python, or C++ execution.",
      disabled: true,
    });
  }

  try {
    const response = await fetch(sandboxUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...parsed.data, timeoutMs: 10_000, memoryMb: 256 }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await response.json();
    return res.status(response.ok ? 200 : 502).json(data);
  } catch (error: any) {
    return res.status(502).json({ success: false, output: "The secure code execution service is unavailable or timed out." });
  }
});

// Converse with Gemini screening bot
app.post("/api/interview/converse", requireAuth, async (req, res) => {
  const { sessionId, candidateSpeech, currentCode, voiceEnabled } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: "Missing sessionId." });
  }

  const sessions = readJSONFile<any[]>(SESSIONS_FILE, []);
  const sessionIdx = sessions.findIndex(s => s.id === sessionId);
  if (sessionIdx === -1) {
    return res.status(404).json({ error: "Session not found." });
  }

  const session = sessions[sessionIdx];
  if (!canAccessSession(req, session)) {
    return res.status(403).json({ error: "Access denied." });
  }
  if (session.status === "completed") {
    return res.status(409).json({ error: "This interview is already completed." });
  }
  const templates = readJSONFile(DATA_DIR + "/templates.json", DEFAULT_CHALLENGES);
  const challenge = templates.find(t => t.id === session.challengeId) || DEFAULT_CHALLENGES[0];

  try {
    const ai = getGeminiClient();

    // Compile previous transcript for Gemini context
    const formattedHistory = session.chatHistory
      .filter((m: any) => m.sender !== "system")
      .map((m: any) => `${m.sender === "agent" ? "Interviewer" : "Candidate"}: ${m.text}`)
      .join("\n");

    const systemPrompt = `You are an elite, highly professional, warm, yet rigorous technical recruiter conducting a first-round technical screening interview.
Candidate Name: ${session.candidateName}
Position applied for: ${session.role}
Primary Coding Language: ${session.language}

Coding Challenge Title: "${challenge.title}"
Challenge Description:
${challenge.description}

Expected Complexity: Time: ${challenge.expectedComplexity.time}, Space: ${challenge.expectedComplexity.space}
Solution Reference:
${challenge.solutionTemplate}

Current Interview Phase: ${session.currentPhase}

Instructions for your interaction behavior:
- Be a realistic interviewer. Speak warmly, supportively, but firmly.
- Guide the candidate through 4 phases of an interview:
  1. INTRODUCTION: Welcome them, confirm details, ask them to read the description, and prompt them to describe their initial approach and ask clarifying questions BEFORE they write code. (Once they've done that, say you are ready for them to write code, and transition to CODING phase).
  2. CODING: Ask them about their choice of data structures or time complexity as they write code. Encourage them to explain their code out loud.
  3. REFINEMENT: Challenge their implementation. Ask about edge cases (e.g. empty inputs, duplicate numbers, boundary sizes) and how they could optimize time/space complexity.
  4. WRAP_UP: End with a quick wrap-up, scaling question, or general communication question, then say goodbye.
- DO NOT generate code or solve the problem for the candidate. Offer micro-hints only if they are clearly stuck or ask for help.
- Do not make the phases move too fast. Complete each step.
- Update the 'updatedPhase' field only when a logical transition makes sense.

You MUST respond in strict JSON format matching the schema below.
Response Mime-Type: application/json`;

    const userPrompt = `--- CONVERSATION HISTORY ---
${formattedHistory}

--- CANDIDATE LATEST SPOKEN INPUT ---
Candidate: "${candidateSpeech || '(Candidate is silent, waiting for your instruction or reviewing the code)'}"

--- CANDIDATE CURRENT CODE IN EDITOR ---
\`\`\`${session.language}
${currentCode || '// No code written yet.'}
\`\`\`

Generate your next response, keeping it highly natural for speech synthesis (clear sentences, no markdown bold/bullet points in the spoken agentResponse). Recommend the next phase if transitioning.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agentResponse: {
              type: Type.STRING,
              description: "The verbal reply to speak and display to the candidate. Make it conversational, comfortable for text-to-speech, completely free of asterisks, markup, or markdown symbols."
            },
            updatedPhase: {
              type: Type.STRING,
              enum: ["INTRODUCTION", "CODING", "REFINEMENT", "WRAP_UP"],
              description: "The phase of the interview we are currently in or transitioning into."
            },
            evaluationNotes: {
              type: Type.STRING,
              description: "Brief internal interviewer observations of candidate's skill, comprehension, communication, or composure in this step."
            },
            hintsOffered: {
              type: Type.STRING,
              description: "Any hints verbally supplied, if the candidate explicitly asked for help or was completely stuck."
            },
            isInterviewComplete: {
              type: Type.BOOLEAN,
              description: "Set to true ONLY if we are wrapping up Phase 4 (WRAP_UP) and terminating the interview session."
            }
          },
          required: ["agentResponse", "updatedPhase", "evaluationNotes", "isInterviewComplete"]
        }
      }
    });

    const aiResult = JSON.parse(response.text.trim());

    // Generate Audio with Gemini TTS if voiceEnabled
    let audioBase64 = "";
    if (voiceEnabled && aiResult.agentResponse) {
      try {
        const ttsResponse = await ai.models.generateContent({
          model: "gemini-3.1-flash-tts-preview",
          contents: [{ parts: [{ text: aiResult.agentResponse }] }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Kore" } // A professional voice
              }
            }
          }
        });
        audioBase64 = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
      } catch (err) {
        console.warn("Gemini TTS failed, falling back to Web Speech Synthesis on client:", err);
      }
    }

    // Update Session
    const nowStr = new Date().toISOString();
    
    // Add user message to history
    if (candidateSpeech) {
      session.chatHistory.push({
        id: `msg-cand-${Date.now()}`,
        sender: "candidate",
        text: candidateSpeech,
        timestamp: nowStr,
        phase: session.currentPhase
      });
    }

    // Add agent reply
    const agentMsgId = `msg-agent-${Date.now()}`;
    session.chatHistory.push({
      id: agentMsgId,
      sender: "agent",
      text: aiResult.agentResponse,
      timestamp: nowStr,
      phase: aiResult.updatedPhase,
      audioUrl: audioBase64 ? `data:audio/pcm;base64,${audioBase64}` : undefined
    });

    session.currentPhase = aiResult.updatedPhase;
    session.currentCode = currentCode;

    if (aiResult.isInterviewComplete) {
      session.status = "completed";
      session.completedAt = nowStr;
    }

    // Save updated session
    sessions[sessionIdx] = session;
    writeJSONFile(SESSIONS_FILE, sessions);

    res.json({
      agentResponse: aiResult.agentResponse,
      phase: aiResult.updatedPhase,
      audioBase64: audioBase64,
      isInterviewComplete: aiResult.isInterviewComplete
    });

  } catch (error: any) {
    console.error("Converse API error:", error);
    res.status(500).json({ error: error.message || "Failed to converse with Gemini." });
  }
});

// Trigger full interview evaluation on completion
app.post("/api/interview/:id/evaluate", requireAuth, async (req, res) => {
  const sessions = readJSONFile<any[]>(SESSIONS_FILE, []);
  const sessionIdx = sessions.findIndex(s => s.id === req.params.id);
  if (sessionIdx === -1) {
    return res.status(404).json({ error: "Session not found." });
  }

  const session = sessions[sessionIdx];
  if (!canAccessSession(req, session)) {
    return res.status(403).json({ error: "Access denied." });
  }
  if (session.status !== "completed") {
    return res.status(409).json({ error: "Evaluation is available only after valid interview completion." });
  }
  if (session.evaluation) {
    return res.json(session.evaluation);
  }
  const templates = readJSONFile(TEMPLATES_FILE, DEFAULT_CHALLENGES);
  const challenge = templates.find(t => t.id === session.challengeId) || DEFAULT_CHALLENGES[0];

  try {
    const ai = getGeminiClient();

    const historyStr = session.chatHistory
      .map((m: any) => `[${m.sender.toUpperCase()}] ${m.text}`)
      .join("\n\n");

    const codeTimeline = session.codeHistory
      .map((c: any, i: number) => `Revision ${i + 1} (${c.phase}):\n${c.code}`)
      .join("\n\n---\n\n");

    const evaluationPrompt = `You are a Principal Software Engineering Interviewer and Recruiter. Evaluate this candidate's screening session transcript and code history.

Candidate Name: ${session.candidateName}
Candidate Email: ${session.candidateEmail}
Role Target: ${session.role}
Programming Language: ${session.language}
Coding Challenge: "${challenge.title}"
Expected Complexity: Time: ${challenge.expectedComplexity.time}, Space: ${challenge.expectedComplexity.space}
Solution Reference:
${challenge.solutionTemplate}

--- COMPLETED INTERVIEW TRANSCRIPT ---
${historyStr}

--- CODE REVISION TIMELINE ---
${codeTimeline}

--- FINAL CODE SUBMITTED ---
\`\`\`${session.language}
${session.currentCode}
\`\`\`

Perform an exhaustive, rigorous evaluation of this candidate. Judge on:
1. PROBLEM SOLVING: Algorithm accuracy, correctness, awareness of edge cases, efficiency (time/space complexity explanation), ability to make progress with minimal guidance.
2. COMMUNICATION: Structured explanation, clarity, active asking of clarifying questions, articulation of thoughts while coding.
3. CODE QUALITY: Clean structure, naming, comments, avoidance of bugs or type errors, logical simplicity.
4. COMPOSURE: Confident responses, willingness to take hints, constructive reaction to criticisms or optimized edge case challenges.

You MUST respond in strict JSON matching the schema of InterviewEvaluation.
Response Mime-Type: application/json`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ role: "user", parts: [{ text: evaluationPrompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scores: {
              type: Type.OBJECT,
              properties: {
                overall: { type: Type.INTEGER, description: "1 to 10 scale rating" },
                problemSolving: { type: Type.INTEGER, description: "1 to 10 scale rating" },
                communication: { type: Type.INTEGER, description: "1 to 10 scale rating" },
                codeQuality: { type: Type.INTEGER, description: "1 to 10 scale rating" },
                composure: { type: Type.INTEGER, description: "1 to 10 scale rating" }
              },
              required: ["overall", "problemSolving", "communication", "codeQuality", "composure"]
            },
            summary: { type: Type.STRING, description: "A high-level synthesis of their performance (3-4 sentences)." },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of key technical and non-technical strengths shown during screening."
            },
            weaknesses: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of key areas where the candidate was deficient or struggled."
            },
            verdict: {
              type: Type.STRING,
              enum: ["Strong Hire", "Hire", "No Hire", "Strong No Hire"],
              description: "Recruiter recommendations recommendation"
            },
            suggestedLevel: {
              type: Type.STRING,
              description: "Suggested engineer grade (e.g. L3 Junior, L4 Mid, L5 Senior, L6 Staff)"
            },
            detailedCritiques: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    enum: ["problem_solving", "communication", "code_quality", "composure"]
                  },
                  score: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  positiveFeedback: { type: Type.STRING },
                  areasToImprove: { type: Type.STRING }
                },
                required: ["category", "score", "title", "positiveFeedback", "areasToImprove"]
              }
            }
          },
          required: ["scores", "summary", "strengths", "weaknesses", "verdict", "suggestedLevel", "detailedCritiques"]
        }
      }
    });

    const evalResult = JSON.parse(response.text.trim());

    // Update session with evaluation
    session.status = "completed";
    session.completedAt = session.completedAt || new Date().toISOString();
    session.evaluation = evalResult;

    sessions[sessionIdx] = session;
    writeJSONFile(SESSIONS_FILE, sessions);

    res.json(evalResult);

  } catch (error: any) {
    console.error("Evaluation API error:", error);
    res.status(500).json({ error: error.message || "Failed to perform AI evaluation." });
  }
});

// ─────────────────────────────────────────────────────────────
//  NEW CAREER COACH API ENDPOINTS
// ─────────────────────────────────────────────────────────────

// Analyze a resume
app.post("/api/resume/analyze", requireAuth, async (req, res) => {
  const { resumeText } = req.body;
  if (!resumeText || typeof resumeText !== "string") {
    return res.status(400).json({ error: "resumeText is required." });
  }
  try {
    const ai = getGeminiClient();
    const prompt = `You are an expert technical recruiter and career coach. Analyze the following resume and provide structured feedback.

Resume Text:
${resumeText}

Provide a comprehensive analysis including:
1. Detected skills (technical + soft)
2. Work experience bullets extracted
3. Education background
4. Suggested job roles that match the profile
5. Key strength areas
6. Gap areas that need improvement
7. An overall resume quality score from 1-10
8. A brief 2-3 sentence summary
9. Specific improvement tips (4-5 actionable tips)

Respond in JSON matching the schema provided.`;

    const { Type } = await import("@google/genai");
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            experience: { type: Type.ARRAY, items: { type: Type.STRING } },
            education: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
            strengthAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            gapAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            overallScore: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            improvementTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["skills", "experience", "education", "suggestedRoles", "strengthAreas", "gapAreas", "overallScore", "summary", "improvementTips"]
        }
      }
    });

    const analysis = JSON.parse(response.text.trim());
    const id = `resume-${Date.now()}`;
    res.json({ id, analysis });
  } catch (err: any) {
    console.error("Resume analyze error:", err);
    res.status(500).json({ error: err.message || "Failed to analyze resume." });
  }
});

// Analyze a job description
app.post("/api/jd/analyze", requireAuth, async (req, res) => {
  const { company, role, jdText } = req.body;
  if (!jdText || typeof jdText !== "string") {
    return res.status(400).json({ error: "jdText is required." });
  }
  try {
    const ai = getGeminiClient();
    const { Type } = await import("@google/genai");
    const prompt = `Analyze this job description for "${role || "Software Engineer"}" at "${company || "a tech company"}".

Job Description:
${jdText}

Extract: required skills, nice-to-have skills, experience level, key responsibilities, cultural keywords, and likely interview topics.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            niceToHaveSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            experienceLevel: { type: Type.STRING },
            keyResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
            culturalKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            interviewTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["requiredSkills", "niceToHaveSkills", "experienceLevel", "keyResponsibilities", "culturalKeywords", "interviewTopics"]
        }
      }
    });

    const analysis = JSON.parse(response.text.trim());
    const id = `jd-${Date.now()}`;
    res.json({ id, analysis });
  } catch (err: any) {
    console.error("JD analyze error:", err);
    res.status(500).json({ error: err.message || "Failed to analyze JD." });
  }
});

// Match resume vs job description
app.post("/api/match/resume-jd", requireAuth, async (req, res) => {
  const { resumeText, jdText } = req.body;
  if (!resumeText || !jdText) {
    return res.status(400).json({ error: "resumeText and jdText are required." });
  }
  try {
    const ai = getGeminiClient();
    const { Type } = await import("@google/genai");
    const prompt = `You are a senior recruiter. Compare this resume against the job description and compute a match score.

Resume:
${resumeText}

Job Description:
${jdText}

Provide: match score (0-100), matched skills, missing skills, tailored improvement tips, and interview probability (High/Medium/Low).`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchScore: { type: Type.INTEGER, description: "0-100 match percentage" },
            matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
            interviewProbability: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
            tailoredTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["matchScore", "matchedSkills", "missingSkills", "suggestedImprovements", "interviewProbability", "tailoredTips"]
        }
      }
    });

    res.json(JSON.parse(response.text.trim()));
  } catch (err: any) {
    console.error("Match error:", err);
    res.status(500).json({ error: err.message || "Failed to compute match." });
  }
});

// Generate personalized interview questions
app.post("/api/interview/generate-questions", requireAuth, async (req, res) => {
  const { targetRole, targetCompany, resumeText, interviewTypes, questionCount } = req.body;
  if (!targetRole) return res.status(400).json({ error: "targetRole is required." });

  try {
    const ai = getGeminiClient();
    const { Type } = await import("@google/genai");
    const count = Math.min(20, Math.max(5, Number(questionCount) || 10));
    const types = Array.isArray(interviewTypes) ? interviewTypes.join(", ") : "technical";

    const prompt = `Generate ${count} personalized interview questions for a "${targetRole}" role${targetCompany ? ` at ${targetCompany}` : ""}.
Types to include: ${types}.
${resumeText ? `Candidate background: ${resumeText.slice(0, 800)}` : ""}

For each question provide: type, question text, difficulty (Easy/Medium/Hard), topic, sample answer, and 1-2 follow-up questions where relevant.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ["technical", "behavioral", "system_design", "coding"] },
                  question: { type: Type.STRING },
                  difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
                  topic: { type: Type.STRING },
                  sampleAnswer: { type: Type.STRING },
                  followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["id", "type", "question", "difficulty", "topic"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    res.json(JSON.parse(response.text.trim()));
  } catch (err: any) {
    console.error("Generate questions error:", err);
    res.status(500).json({ error: err.message || "Failed to generate questions." });
  }
});

// Generate company-role specific interview questions
app.post("/api/interview/company-role-questions", requireAuth, async (req, res) => {
  const { company, role, level } = req.body;
  if (!company || !role) return res.status(400).json({ error: "company and role are required." });

  try {
    const ai = getGeminiClient();
    const { Type } = await import("@google/genai");

    const prompt = `You are a technical recruiter at ${company}. Generate 8 realistic interview questions for a ${level || "mid-level"} ${role} position at ${company}.
Include a mix of: coding/technical, behavioral, and system design questions.
Make questions specific to ${company}'s known interview style and culture where possible.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ["technical", "behavioral", "system_design", "coding"] },
                  question: { type: Type.STRING },
                  difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
                  topic: { type: Type.STRING },
                  sampleAnswer: { type: Type.STRING },
                  followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["id", "type", "question", "difficulty", "topic"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    res.json(JSON.parse(response.text.trim()));
  } catch (err: any) {
    console.error("Company questions error:", err);
    res.status(500).json({ error: err.message || "Failed to generate company questions." });
  }
});

// Generate practice plan
app.post("/api/practice-plan/generate", requireAuth, async (req, res) => {
  const { targetRole, targetCompany, timeline, avgScore, sessionCount } = req.body;
  if (!targetRole) return res.status(400).json({ error: "targetRole is required." });

  try {
    const ai = getGeminiClient();
    const { Type } = await import("@google/genai");
    const weeks = Math.min(12, Math.max(2, Number(timeline) || 4));
    const readiness = Math.min(85, Math.round((Number(avgScore) || 0) * 10 + (sessionCount > 0 ? 10 : 0)));
    const readyDate = new Date();
    readyDate.setDate(readyDate.getDate() + weeks * 7);

    const prompt = `Create a ${weeks}-week personalized interview practice plan for a "${targetRole}" role${targetCompany ? ` at ${targetCompany}` : ""}.
Current readiness score: ${readiness}/100. Sessions completed: ${sessionCount || 0}.
Provide weekly goals with specific tasks, estimated hours, and priority topics.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            weeklyGoals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  week: { type: Type.INTEGER },
                  focus: { type: Type.STRING },
                  tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimatedHours: { type: Type.INTEGER }
                },
                required: ["week", "focus", "tasks", "estimatedHours"]
              }
            },
            priorityTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedChallenges: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["weeklyGoals", "priorityTopics", "recommendedChallenges"]
        }
      }
    });

    const planData = JSON.parse(response.text.trim());
    const user = (req as any).user;
    res.json({
      id: `plan-${Date.now()}`,
      userId: user.id,
      generatedAt: new Date().toISOString(),
      targetRole,
      targetCompany: targetCompany || undefined,
      readinessScore: readiness,
      estimatedReadyDate: readyDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      ...planData
    });
  } catch (err: any) {
    console.error("Practice plan error:", err);
    res.status(500).json({ error: err.message || "Failed to generate practice plan." });
  }
});

// ─────────────────────────────────────────────────────────────
//  EXISTING DOWNLOAD SOURCE ENDPOINT
// ─────────────────────────────────────────────────────────────

// Provide a single endpoint to download the bundle (e.g., zip or full text archive of files)
// We will generate a direct download containing App.tsx, server.ts, types.ts etc for candidates to download!
app.get("/api/download-source", requireAuth, requireRole("recruiter"), (req, res) => {
  try {
    const files = [
      { path: "server.ts", content: fs.existsSync("server.ts") ? fs.readFileSync("server.ts", "utf-8") : "" },
      { path: "src/types.ts", content: fs.existsSync("src/types.ts") ? fs.readFileSync("src/types.ts", "utf-8") : "" },
      { path: "src/App.tsx", content: fs.existsSync("src/App.tsx") ? fs.readFileSync("src/App.tsx", "utf-8") : "" },
      { path: "src/index.css", content: fs.existsSync("src/index.css") ? fs.readFileSync("src/index.css", "utf-8") : "" },
      { path: "package.json", content: fs.existsSync("package.json") ? fs.readFileSync("package.json", "utf-8") : "" },
      { path: "vite.config.ts", content: fs.existsSync("vite.config.ts") ? fs.readFileSync("vite.config.ts", "utf-8") : "" },
    ];

    res.setHeader("Content-Disposition", "attachment; filename=technical-interview-agent-source.json");
    res.setHeader("Content-Type", "application/json");
    res.json({
      projectName: "The Technical Interview Agent",
      description: "A voice-driven AI bot that runs first-round technical screening, evaluating candidates on both problem-solving and communication.",
      exportedAt: new Date().toISOString(),
      files
    });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to assemble source archive: " + err.message });
  }
});


// ---------------- EXPRESS VITE MIDDLEWARE / PRODUCTION STATIC SERVER ----------------

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled API error:", err);
  res.status(err.status || 500).json({ error: "An unexpected server error occurred." });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite HMR...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve static files from compiled dist directory
    app.use(express.static(distPath));
    
    // Serve index.html as fallback for React SPA routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
