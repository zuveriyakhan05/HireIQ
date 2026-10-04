/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, FileText, Briefcase, GitCompare, Wand2,
  Mic, Code2, BarChart2, AlertTriangle, History, Zap,
  BookOpen, Building2, ClipboardList, LogOut, Menu, X, ChevronRight,
} from "lucide-react";
import Logo from "./Logo";
import type { User } from "../types";

interface AppLayoutProps {
  currentUser: User;
  onLogout: () => void;
  children: React.ReactNode;
}

const candidateNav = [
  { to: "/dashboard",        icon: LayoutDashboard, label: "Dashboard" },
  { to: "/resume",           icon: FileText,         label: "Resume Analyzer" },
  { to: "/job-description",  icon: Briefcase,        label: "JD Analyzer" },
  { to: "/match",            icon: GitCompare,        label: "Resume–JD Match" },
  { to: "/generate",         icon: Wand2,            label: "Interview Generator" },
  { to: "/voice-interview",  icon: Mic,              label: "Voice Interview" },
  { to: "/coding-interview", icon: Code2,            label: "Coding Interview" },
  { to: "/company-role",     icon: Building2,        label: "Company / Role Prep" },
  { to: "/analytics",        icon: BarChart2,        label: "Analytics" },
  { to: "/weaknesses",       icon: AlertTriangle,    label: "Weakness Tracker" },
  { to: "/history",          icon: History,          label: "Interview History" },
  { to: "/readiness",        icon: Zap,              label: "AI Readiness Score" },
  { to: "/practice-plan",    icon: BookOpen,         label: "Practice Plan" },
  { to: "/report",           icon: ClipboardList,    label: "AI Report" },
];

const recruiterNav = [
  { to: "/recruiter",        icon: LayoutDashboard, label: "Command Center" },
  { to: "/history",          icon: History,          label: "Session Logs" },
  { to: "/analytics",        icon: BarChart2,        label: "Analytics" },
  { to: "/report",           icon: ClipboardList,    label: "Reports" },
];

export default function AppLayout({ currentUser, onLogout, children }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = currentUser.role === "recruiter" ? recruiterNav : candidateNav;

  const handleLogout = () => {
    onLogout();
    navigate("/auth");
  };

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => (
    <aside
      className={`flex flex-col h-full shrink-0 overflow-y-auto ${mobile ? "w-64" : "w-60"}`}
      style={{ background: "#1A1A2E", borderRight: "1px solid #232340" }}
    >
      {/* Logo row */}
      <div className="flex items-center justify-between px-5 py-4 shrink-0" style={{ borderBottom: "1px solid #232340" }}>
        <Logo size={32} variant="light" />
        {mobile && (
          <button onClick={() => setSidebarOpen(false)} style={{ color: "#8A8FA8" }}>
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User badge */}
      <div className="px-4 py-3 mx-3 mt-3 mb-1 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: "#C8F04D", color: "#1A1A2E" }}>
            {currentUser.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: "#FFFFFF" }}>{currentUser.name}</p>
            <p className="text-[11px] capitalize" style={{ color: "#8A8FA8" }}>{currentUser.role}</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-3 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => mobile && setSidebarOpen(false)}
            className={({ isActive }) =>
              `sidebar-link${isActive ? " active" : ""}`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{label}</span>
            <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 shrink-0" />
          </NavLink>
        ))}
      </nav>

      {/* Sign out */}
      <div className="px-3 pb-4 shrink-0" style={{ borderTop: "1px solid #232340", paddingTop: "12px" }}>
        <button
          onClick={handleLogout}
          className="sidebar-link w-full"
          style={{ color: "#F87171" }}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#F5F5EF" }}>
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <header
          className="flex items-center justify-between px-4 py-3 shrink-0 md:hidden"
          style={{ background: "#fff", borderBottom: "1.5px solid #E8E8E2" }}
        >
          <button onClick={() => setSidebarOpen(true)} style={{ color: "#1A1A2E" }}>
            <Menu className="w-5 h-5" />
          </button>
          <Logo size={28} />
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg"
            style={{ color: "#9394A0" }}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
