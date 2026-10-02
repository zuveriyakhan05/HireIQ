/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Users, Terminal, Eye, EyeOff, Loader2 } from "lucide-react";
import type { User, UserRole } from "../types";
import Logo from "./Logo";

// ---------- offline client-side auth store ----------
// Used when the Express backend is unavailable (static / Vite-only deployments).

interface StoredUser extends User {
  passwordHash: string; // plain-text stored only in localStorage — dev/demo only
}

function localUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem("local_users") ?? "[]");
  } catch {
    return [];
  }
}

function saveLocalUsers(users: StoredUser[]) {
  localStorage.setItem("local_users", JSON.stringify(users));
}

function localRegister(name: string, email: string, password: string, role: UserRole): { user: User; token: string } | { error: string } {
  const users = localUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return { error: "An account with that email already exists." };
  }
  const user: StoredUser = {
    id: `local-${Date.now()}`,
    name,
    email: email.toLowerCase(),
    role,
    createdAt: new Date().toISOString(),
    passwordHash: password, // demo only — never do this in production
  };
  saveLocalUsers([...users, user]);
  const token = `local.${btoa(JSON.stringify({ id: user.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }))}`;
  const { passwordHash: _ph, ...publicUser } = user;
  return { user: publicUser, token };
}

function localLogin(email: string, password: string): { user: User; token: string } | { error: string } {
  const users = localUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== password) {
    return { error: "Invalid email or password." };
  }
  const token = `local.${btoa(JSON.stringify({ id: user.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }))}`;
  const { passwordHash: _ph, ...publicUser } = user;
  return { user: publicUser, token };
}

interface AuthPageProps {
  onAuthSuccess: (user: User, token: string) => void;
}

type Tab = "login" | "register";
type Role = "recruiter" | "candidate";

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [tab, setTab] = useState<Tab>("login");
  const [role, setRole] = useState<Role>("candidate");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setError(null);
    setName("");
    setEmail("");
    setPassword("");
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    reset();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }
    if (tab === "register" && !name.trim()) {
      setError("Name is required when registering.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { email: email.trim(), password };
      if (tab === "register") {
        body.name = name.trim();
        body.role = role;
      }

      let usedOffline = false;
      let data: { user?: User; token?: string; error?: string } = {};

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        // If backend returns HTML (e.g. Vite 404) fall through to offline mode
        if (!res.ok || res.headers.get("content-type")?.includes("text/html")) {
          usedOffline = true;
        } else {
          data = await res.json();
          if (!res.ok) {
            setError(data.error ?? "Authentication failed. Please try again.");
            return;
          }
        }
      } catch {
        usedOffline = true;
      }

      if (usedOffline) {
        // Offline / static deployment — use localStorage-backed auth
        const result =
          tab === "register"
            ? localRegister(name.trim(), email.trim(), password, role)
            : localLogin(email.trim(), password);

        if ("error" in result) {
          setError(result.error);
          return;
        }
        data = result;
      }

      if (!data.token || !data.user) {
        setError("Authentication failed. Please try again.");
        return;
      }

      // Persist token in localStorage for session persistence
      localStorage.setItem("auth_token", data.token);
      onAuthSuccess(data.user, data.token);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "linear-gradient(135deg, #7C53E8 0%, #9B72F5 50%, #C8A8FF 100%)" }}>
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-2/5 p-12 text-white">
        {/* Logo */}
        <Logo size={40} variant="light" />

        {/* Hero copy */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-[#C8F04D] animate-pulse" />
            AI-Powered Screening Engine
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight">
            First-Round<br />Screening on<br />
            <span style={{ color: "#C8F04D" }}>Voice Autopilot.</span>
          </h1>
          <p className="text-white/70 text-sm leading-relaxed max-w-xs">
            Voice-driven AI conducts professional engineering interviews, validates code in real-time, and scores communication & logic.
          </p>

          {/* Feature pills */}
          <div className="space-y-2.5 pt-2">
            {["Voice-driven oral Q&A", "Live IDE with syntax validation", "Dual AI critique engine"].map((f) => (
              <div key={f} className="flex items-center gap-3 text-sm">
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: "#C8F04D" }}>
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="#1A1A2E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span className="text-white/80">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/40 text-xs">Google AI Studio Build Hackathon</p>
      </div>

      {/* Right panel — auth card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <Logo size={34} variant="light" />
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden" style={{ boxShadow: "0 32px 64px rgba(0,0,0,0.18)" }}>
            {/* Tab bar */}
            <div className="flex p-2 gap-1" style={{ background: "#F5F5EF" }}>
              {(["login", "register"] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => switchTab(t)}
                  className="flex-1 py-2.5 rounded-2xl text-sm font-semibold transition-all"
                  style={
                    tab === t
                      ? { background: "#1A1A2E", color: "#fff" }
                      : { color: "#9394A0" }
                  }
                >
                  {t === "login" ? "Sign In" : "Create Account"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div>
                <h2 className="text-xl font-bold" style={{ color: "#1A1A2E" }}>
                  {tab === "login" ? "Welcome back 👋" : "Join the platform"}
                </h2>
                <p className="text-sm mt-1" style={{ color: "#9394A0" }}>
                  {tab === "login"
                    ? "Enter your credentials to continue"
                    : "Create your account to get started"}
                </p>
              </div>

              {/* Role selector — register only */}
              {tab === "register" && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#5C5F72" }}>
                    I am a…
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { val: "candidate" as Role, icon: <Terminal className="w-4 h-4" />, label: "Candidate" },
                      { val: "recruiter" as Role, icon: <Users className="w-4 h-4" />, label: "Recruiter" },
                    ]).map(({ val, icon, label }) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRole(val)}
                        className="flex items-center justify-center gap-2 py-3 rounded-2xl border-2 text-sm font-semibold transition-all"
                        style={
                          role === val
                            ? { borderColor: "#C8F04D", background: "#F7FDE8", color: "#1A1A2E" }
                            : { borderColor: "#E8E8E2", color: "#9394A0" }
                        }
                      >
                        {icon}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Name — register only */}
              {tab === "register" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    autoComplete="name"
                    className="w-full rounded-2xl px-4 py-3 text-sm outline-none transition-all"
                    style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "#7C53E8")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "#E8E8E2")}
                  />
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-2xl px-4 py-3 text-sm outline-none transition-all"
                  style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "#7C53E8")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "#E8E8E2")}
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "#5C5F72" }}>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    autoComplete={tab === "login" ? "current-password" : "new-password"}
                    required
                    className="w-full rounded-2xl px-4 py-3 pr-11 text-sm outline-none transition-all"
                    style={{ background: "#F5F5EF", border: "1.5px solid #E8E8E2", color: "#1A1A2E" }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "#7C53E8")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "#E8E8E2")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: "#9394A0" }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl text-sm" style={{ background: "#FFF0F0", border: "1px solid #FFCDD2", color: "#C62828" }}>
                  <svg className="w-4 h-4 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: "#1A1A2E", color: "#C8F04D" }}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {tab === "login" ? "Signing in…" : "Creating account…"}
                  </>
                ) : tab === "login" ? "Sign In →" : "Create Account →"}
              </button>

              {/* Switch hint */}
              <p className="text-center text-sm" style={{ color: "#9394A0" }}>
                {tab === "login" ? (
                  <>No account yet?{" "}
                    <button type="button" onClick={() => switchTab("register")} className="font-semibold underline transition" style={{ color: "#7C53E8" }}>
                      Register here
                    </button>
                  </>
                ) : (
                  <>Already have an account?{" "}
                    <button type="button" onClick={() => switchTab("login")} className="font-semibold underline transition" style={{ color: "#7C53E8" }}>
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
