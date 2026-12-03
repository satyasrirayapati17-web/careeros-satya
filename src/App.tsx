/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  BookOpen,
  Bot,
  Briefcase,
  Compass,
  FileText,
  FolderGit2,
  LayoutDashboard,
  Map,
  Menu,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { CareerProvider, useCareer } from "./context/CareerContext";
import { OverviewModule } from "./components/OverviewModule";
import { DiscoverModule } from "./components/DiscoverModule";
import { RoadmapModule } from "./components/RoadmapModule";
import { LearnModule } from "./components/LearnModule";
import { ProjectsModule } from "./components/ProjectsModule";
import { OpportunitiesModule } from "./components/OpportunitiesModule";
import { IdentityModule } from "./components/IdentityModule";
import { JobsModule } from "./components/JobsModule";
import { AgentModule } from "./components/AgentModule";
import type { ModuleId } from "./types";

const NAV_ITEMS: {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "discover", label: "Discover", icon: Compass },
  { id: "roadmap", label: "Career Roadmap", icon: Map },
  { id: "learn", label: "Learn & Upskill", icon: BookOpen },
  { id: "projects", label: "Build Projects", icon: FolderGit2 },
  { id: "opportunities", label: "Opportunities", icon: Trophy },
  { id: "identity", label: "Professional Identity", icon: FileText },
  { id: "jobs", label: "Internships & Jobs", icon: Briefcase },
  { id: "agent", label: "AI Career Agent", icon: Bot },
];

function WorkspaceShell() {
  const { state, activeModule, setActiveModule, readiness, resetWorkspace } = useCareer();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  const handleNavigate = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  const renderModule = () => {
    switch (activeModule) {
      case "overview":
        return <OverviewModule />;
      case "discover":
        return <DiscoverModule />;
      case "roadmap":
        return <RoadmapModule />;
      case "learn":
        return <LearnModule />;
      case "projects":
        return <ProjectsModule />;
      case "opportunities":
        return <OpportunitiesModule />;
      case "identity":
        return <IdentityModule />;
      case "jobs":
        return <JobsModule />;
      case "agent":
        return <AgentModule />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Navy Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-navy-900 text-white border-r border-navy-800">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <button
            onClick={() => handleNavigate("overview")}
            className="text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            CareerOS
          </button>
          <span className="text-xs font-mono tabular-nums text-violet-300">
            {readiness.totalScore}%
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-violet-600 text-white"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/student_avatar_portrait_1796275474606.jpg"
              alt={state.profile.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{state.profile.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{state.profile.targetRole}</p>
            </div>
          </div>
          <button
            onClick={resetWorkspace}
            className="w-full px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-navy-900 text-white h-full flex flex-col z-10">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="text-lg font-extrabold tracking-tight text-white">CareerOS</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-violet-600 text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                onClick={resetWorkspace}
                className="w-full px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-navy-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-500 whitespace-nowrap hidden sm:inline">
              CareerOS
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-navy-900 truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeModule !== "agent" ? (
              <button
                onClick={() => setActiveModule("agent")}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask AI Agent
              </button>
            ) : (
              <button
                onClick={() => setActiveModule("overview")}
                className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Dashboard
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <CareerProvider>
      <WorkspaceShell />
    </CareerProvider>
  );
}
