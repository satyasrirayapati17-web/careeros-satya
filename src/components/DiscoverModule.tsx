import React, { useState } from "react";
import { AlertCircle, ArrowRight, Check, Loader2, Plus, Sparkles, X } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { CareerMatch, CareerRoadmap, SkillGapAnalysis } from "../types";

interface SkillGapResponse {
  recommendedCareers: CareerMatch[];
  targetAnalysis: SkillGapAnalysis;
}

export function DiscoverModule() {
  const {
    state,
    updateProfile,
    addSkill,
    removeSkill,
    setDiscoveryResults,
    setTargetCareer,
    setRoadmap,
    setActiveModule,
  } = useCareer();

  const [newSkill, setNewSkill] = useState("");
  const [interestsText, setInterestsText] = useState(state.profile.interests.join(", "));
  const [loading, setLoading] = useState(false);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    addSkill(newSkill);
    setNewSkill("");
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const parsedInterests = interestsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateProfile({ interests: parsedInterests });

    try {
      const result = await postAI<
        {
          major: string;
          year: string;
          interests: string[];
          currentSkills: string[];
          targetRole: string;
          hoursPerWeek: number;
        },
        SkillGapResponse
      >("/api/ai/skill-gap", {
        major: state.profile.major,
        year: state.profile.year,
        interests: parsedInterests,
        currentSkills: state.profile.skills,
        targetRole: state.profile.targetRole,
        hoursPerWeek: state.profile.hoursPerWeek,
      });

      setDiscoveryResults(result.recommendedCareers, result.targetAnalysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run AI skill gap scan.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAndBuildRoadmap = async (career: CareerMatch) => {
    setTargetCareer(career.title, career.missingSkills);
    setRoadmapLoading(true);
    setError(null);

    try {
      const roadmapRes = await postAI<
        {
          targetRole: string;
          currentSkills: string[];
          missingSkills: string[];
          hoursPerWeek: number;
          graduationYear: string;
        },
        CareerRoadmap
      >("/api/ai/roadmap", {
        targetRole: career.title,
        currentSkills: state.profile.skills,
        missingSkills: career.missingSkills,
        hoursPerWeek: state.profile.hoursPerWeek,
        graduationYear: state.profile.graduationYear,
      });

      const normalized: CareerRoadmap = {
        ...roadmapRes,
        phases: roadmapRes.phases.map((phase) => ({
          ...phase,
          milestones: phase.milestones.map((m, idx) => ({
            ...m,
            id: m.id || `ms-${Date.now()}-${idx}`,
            completed: false,
          })),
        })),
      };
      setRoadmap(normalized);
      setActiveModule("roadmap");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate roadmap.");
    } finally {
      setRoadmapLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Intro Strip */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
          <p className="text-xs font-medium text-violet-700">
            Module 01 · Career Discovery & AI Skill Gap Detection
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Discover high-fit careers and detect your exact skill gaps
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
            Update your major, current skills, and interests below. Gemini AI evaluates your profile against live entry-level benchmarks to uncover matched career paths and the exact missing skills to close first.
          </p>
        </div>
        <div className="lg:col-span-5 min-h-[180px] bg-navy-900">
          <img
            src="/src/assets/images/career_workspace_hero_1796275475281.jpg"
            alt="Modern student workspace with analytics charts"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div>
            <p className="font-semibold">AI Analysis Error</p>
            <p className="text-rose-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Profile Inputs & Skill Inventory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Student Profile & Target Role</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {state.profile.skills.length} skills logged
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Academic Major</span>
              <input
                type="text"
                value={state.profile.major}
                onChange={(e) => updateProfile({ major: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Academic Standing</span>
              <select
                value={state.profile.year}
                onChange={(e) => updateProfile({ year: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-600"
              >
                <option value="Freshman">Freshman</option>
                <option value="Sophomore">Sophomore</option>
                <option value="Junior">Junior</option>
                <option value="Senior">Senior</option>
                <option value="Graduate Student">Graduate Student</option>
              </select>
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Target Career Role</span>
              <input
                type="text"
                value={state.profile.targetRole}
                onChange={(e) => updateProfile({ targetRole: e.target.value })}
                placeholder="e.g., Full-Stack Software Engineer, Product Designer, ML Engineer"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">
                Career Interests (comma-separated)
              </span>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Web Applications, Applied AI, Climate Tech, FinTech"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Weekly Study Hours</span>
              <input
                type="number"
                min={2}
                max={45}
                value={state.profile.hoursPerWeek}
                onChange={(e) => updateProfile({ hoursPerWeek: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Graduation Year</span>
              <input
                type="text"
                value={state.profile.graduationYear}
                onChange={(e) => updateProfile({ graduationYear: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </label>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Uses Gemini AI to benchmark against real internship requirements.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Skill Gaps...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Run AI Career & Gap Analysis
                </>
              )}
            </button>
          </div>
        </form>

        {/* Current Skills Editor */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Your Current Skill Inventory</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add languages, tools, frameworks, or coursework skills you already know.
              </p>
            </div>

            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add a skill (e.g., React, Figma, SQL)"
                className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-2 pt-1">
              {state.profile.skills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => removeSkill(skill)}
                  title={`Remove ${skill}`}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-800 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{skill}</span>
                  <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs text-slate-500">
            Quick add suggestions:{" "}
            {["TypeScript", "React", "Docker", "PostgreSQL", "Figma", "PyTorch"]
              .filter((s) => !state.profile.skills.includes(s))
              .slice(0, 4)
              .map((suggestion, index, arr) => (
                <React.Fragment key={suggestion}>
                  <button
                    type="button"
                    onClick={() => addSkill(suggestion)}
                    className="text-violet-700 hover:underline font-medium cursor-pointer"
                  >
                    + {suggestion}
                  </button>
                  {index < arr.length - 1 ? " · " : ""}
                </React.Fragment>
              ))}
          </div>
        </div>
      </section>

      {/* AI Skill Gap Breakdown Table */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              AI Skill Gap Report: {state.skillGapAnalysis.targetRole}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estimated role readiness:{" "}
              <span className="font-mono tabular-nums font-semibold text-navy-900">
                {state.skillGapAnalysis.readinessEstimate}%
              </span>{" "}
              · Click "Mark Mastered" once you learn a skill
            </p>
          </div>
          <button
            onClick={() => setActiveModule("learn")}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Jump to Free Learning Resources
          </button>
        </div>

        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 pr-4 font-medium">Missing Skill</th>
                <th className="py-3 px-4 font-medium">Priority</th>
                <th className="py-3 px-4 font-medium">Why Employers Expect It</th>
                <th className="py-3 px-4 font-medium text-right">Est. Study</th>
                <th className="py-3 pl-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {state.skillGapAnalysis.missingSkills.map((gap) => {
                const alreadyMastered = state.profile.skills.some(
                  (s) => s.toLowerCase() === gap.skill.toLowerCase()
                );
                return (
                  <tr key={gap.skill} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">{gap.skill}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      {gap.priority}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-md">{gap.reason}</td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                      {gap.estimatedHours} hrs
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      {alreadyMastered ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <Check className="w-3.5 h-3.5" />
                          Mastered
                        </span>
                      ) : (
                        <button
                          onClick={() => addSkill(gap.skill)}
                          className="px-3 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Mark Mastered
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recommended Career Paths */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Recommended Career Paths</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any path to set it as your primary target and auto-generate a personalized roadmap
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {state.recommendedCareers.map((career) => {
            const isActiveTarget =
              career.title.toLowerCase() === state.profile.targetRole.toLowerCase();
            return (
              <div
                key={career.title}
                className={`bg-white rounded-xl border p-6 flex flex-col justify-between gap-5 ${
                  isActiveTarget ? "border-violet-600" : "border-slate-200"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-navy-900">{career.title}</h3>
                    <span className="text-sm font-mono tabular-nums font-bold text-violet-700 shrink-0">
                      {career.matchScore}% fit
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {career.medianEntrySalary} <span aria-hidden="true">·</span> {career.demandTrend}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">{career.summary}</p>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <p className="text-slate-700">
                      <span className="font-semibold">Core Skills:</span>{" "}
                      {career.keySkills.join(" · ")}
                    </p>
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-800">Gaps to Close:</span>{" "}
                      {career.missingSkills.join(" · ")}
                    </p>
                  </div>
                </div>

                <button
                  disabled={roadmapLoading}
                  onClick={() => handleSelectAndBuildRoadmap(career)}
                  className={`w-full px-4 py-2.5 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isActiveTarget
                      ? "bg-navy-900 hover:bg-navy-800 text-white"
                      : "bg-violet-600 hover:bg-violet-700 text-white"
                  }`}
                >
                  {roadmapLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Generating Roadmap...
                    </>
                  ) : (
                    <>
                      {isActiveTarget ? "Rebuild Roadmap for This Role" : "Set Target & Generate Roadmap"}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
