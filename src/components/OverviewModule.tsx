import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Compass,
  FolderGit2,
  Map,
  Plus,
  Trash2,
  BookOpen,
  Briefcase,
  FileText,
  Trophy,
  Bot,
} from "lucide-react";
import { useCareer } from "../context/CareerContext";
import type { DailyGoal, ModuleId } from "../types";

export function OverviewModule() {
  const {
    state,
    readiness,
    setActiveModule,
    toggleDailyGoal,
    addDailyGoal,
    deleteDailyGoal,
  } = useCareer();

  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState<DailyGoal["category"]>("Skill");
  const [goalMinutes, setGoalMinutes] = useState(30);

  const allMilestones = state.roadmap.phases.flatMap((p) => p.milestones);
  const completedMilestones = allMilestones.filter((m) => m.completed).length;
  const completedProjects = state.projects.filter((p) => p.status === "completed").length;
  const doneGoals = state.dailyGoals.filter((g) => g.completed).length;
  const remainingGaps = state.skillGapAnalysis.missingSkills.filter(
    (g) => !state.profile.skills.some((s) => s.toLowerCase() === g.skill.toLowerCase())
  );

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    addDailyGoal({
      title: goalTitle.trim(),
      category: goalCategory,
      minutes: Number(goalMinutes) || 25,
    });
    setGoalTitle("");
  };

  const quickModules: {
    id: ModuleId;
    title: string;
    metric: string;
    action: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "discover",
      title: "Discover",
      metric: `${remainingGaps.length} active skill gaps`,
      action: "Analyze career fit",
      icon: Compass,
    },
    {
      id: "roadmap",
      title: "Career Roadmap",
      metric: `${completedMilestones}/${allMilestones.length} milestones`,
      action: "Open study plan",
      icon: Map,
    },
    {
      id: "learn",
      title: "Learn & Upskill",
      metric: `${state.learningResources.filter((r) => !r.completed).length} free resources left`,
      action: "Take skill quiz",
      icon: BookOpen,
    },
    {
      id: "projects",
      title: "Build Projects",
      metric: `${completedProjects} completed · ${state.projects.length} total`,
      action: "Build portfolio",
      icon: FolderGit2,
    },
    {
      id: "opportunities",
      title: "Opportunities",
      metric: `${state.opportunities.filter((o) => o.saved).length} saved programs`,
      action: "Explore fellowships",
      icon: Trophy,
    },
    {
      id: "identity",
      title: "Professional Identity",
      metric: `${state.resume.experiences.length} experience entries`,
      action: "Edit & export resume",
      icon: FileText,
    },
    {
      id: "jobs",
      title: "Internships & Jobs",
      metric: `${state.jobs.filter((j) => j.status === "applied" || j.status === "interviewing").length} active applications`,
      action: "Track pipeline",
      icon: Briefcase,
    },
    {
      id: "agent",
      title: "AI Career Agent",
      metric: `${state.chatMessages.length} mentor messages`,
      action: "Start coaching",
      icon: Bot,
    },
  ];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (readiness.totalScore / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-navy-900 text-white rounded-xl border border-navy-800 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/src/assets/images/student_avatar_portrait_1796275474606.jpg"
                alt={`${state.profile.name} student portrait`}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-lg object-cover border border-white/15 shrink-0 bg-navy-800"
              />
              <div>
                <p className="text-sm text-slate-300">
                  {state.profile.major} · Class of {state.profile.graduationYear} · {state.profile.streakDays}-day focus streak
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
                  Welcome back, {state.profile.name}
                </h1>
              </div>
            </div>
          </div>

          <div className="space-y-2 max-w-2xl">
            <p className="text-sm text-slate-300 leading-relaxed">
              Active career target:{" "}
              <span className="font-semibold text-white">{state.profile.targetRole}</span>.
              You have mastered{" "}
              <span className="font-mono tabular-nums text-white">{state.profile.skills.length}</span>{" "}
              skills and have{" "}
              <span className="font-mono tabular-nums text-violet-300">{remainingGaps.length}</span>{" "}
              priority skill gaps remaining before summer internship recruiting peaks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setActiveModule("discover")}
              className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run AI Skill Gap Scan
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveModule("roadmap")}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue Roadmap
            </button>
          </div>
        </div>

        {/* Career Readiness Score Card */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Career Readiness Score</h2>
              <p className="text-xs text-slate-500 mt-1">
                Live composite across skills, roadmap, projects, resume, and daily goals
              </p>
            </div>
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="9"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#6D28D9"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold font-mono tabular-nums text-navy-900">
                  {readiness.totalScore}%
                </span>
                <span className="text-[11px] text-slate-500">Ready</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Skill Alignment</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {readiness.skillsScore}/30
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Roadmap Milestones</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {readiness.roadmapScore}/25
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Portfolio Projects</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {readiness.projectsScore}/20
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Resume & Identity</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {readiness.identityScore}/15
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Daily Execution</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {readiness.dailyMomentumScore}/10
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Mastered Skills</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 mt-1">
            {state.profile.skills.length}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {remainingGaps.length} gaps targeted
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Roadmap Progress</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 mt-1">
            {completedMilestones}/{allMilestones.length}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {state.roadmap.estimatedWeeks}-week track
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Projects Built</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 mt-1">
            {completedProjects}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {state.projects.filter((p) => p.status === "in_progress").length} in progress
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Daily Goals Done</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-navy-900 mt-1">
            {doneGoals}/{state.dailyGoals.length}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {state.profile.hoursPerWeek} hrs/wk capacity
          </p>
        </div>
      </section>

      {/* Main Split: Daily Goals + Priority Skill Gaps */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Personalized Daily Goals */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Personalized Daily Goals</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Check off high-leverage tasks to boost your Career Readiness Score
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-violet-700 font-medium">
              {doneGoals} of {state.dailyGoals.length} completed
            </span>
          </div>

          <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Add today's career or study goal..."
              className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
            <select
              value={goalCategory}
              onChange={(e) => setGoalCategory(e.target.value as DailyGoal["category"])}
              aria-label="Goal category"
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              <option value="Skill">Skill</option>
              <option value="Project">Project</option>
              <option value="Career">Career</option>
              <option value="Application">Application</option>
            </select>
            <input
              type="number"
              min={5}
              max={240}
              value={goalMinutes}
              onChange={(e) => setGoalMinutes(Number(e.target.value))}
              aria-label="Estimated minutes"
              className="w-20 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Goal
            </button>
          </form>

          {state.dailyGoals.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border-t border-slate-100">
              No daily goals added yet. Add a focused 20–45 minute goal above to build momentum.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {state.dailyGoals.map((goal) => (
                <li
                  key={goal.id}
                  className="py-3.5 flex items-start justify-between gap-3 group"
                >
                  <button
                    onClick={() => toggleDailyGoal(goal.id)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        goal.completed
                          ? "bg-violet-600 border-violet-600 text-white"
                          : "border-slate-300 bg-white group-hover:border-violet-500"
                      }`}
                    >
                      {goal.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          goal.completed ? "line-through text-slate-400" : "text-slate-900"
                        }`}
                      >
                        {goal.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {goal.category} <span aria-hidden="true">·</span>{" "}
                        <span className="font-mono tabular-nums">{goal.minutes} min</span>
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => deleteDailyGoal(goal.id)}
                    aria-label={`Delete goal ${goal.title}`}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* AI Skill Gap Snapshot */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Priority Skill Gaps</h2>
              <button
                onClick={() => setActiveModule("discover")}
                className="text-xs font-medium text-violet-700 hover:text-violet-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Re-analyze
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Detected for <span className="font-medium text-slate-700">{state.skillGapAnalysis.targetRole}</span>
            </p>

            {remainingGaps.length === 0 ? (
              <div className="py-6 text-sm text-emerald-700 border-t border-slate-100">
                All detected skill gaps for {state.profile.targetRole} are currently marked as mastered.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {remainingGaps.slice(0, 4).map((gap) => (
                  <div key={gap.skill} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{gap.skill}</span>
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {gap.priority} · {gap.estimatedHours}h
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{gap.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => setActiveModule("learn")}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Free Courses
            </button>
            <button
              onClick={() => setActiveModule("projects")}
              className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Build Gap Projects
            </button>
          </div>
        </div>
      </section>

      {/* All 8 Modules Directory */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">CareerOS Workspace Modules</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Move systematically from career discovery to internships and readiness
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => setActiveModule(mod.id)}
                className="bg-white hover:border-violet-400 text-left rounded-xl border border-slate-200 p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-navy-900/5 text-navy-900 group-hover:bg-violet-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-600 transition-colors" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{mod.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{mod.metric}</p>
                </div>
                <span className="text-xs font-medium text-violet-700">{mod.action}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
