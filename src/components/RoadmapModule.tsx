import React, { useState } from "react";
import { AlertCircle, Check, Loader2, Plus, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { CareerRoadmap } from "../types";

export function RoadmapModule() {
  const { state, setRoadmap, toggleMilestone, addCustomMilestone } = useCareer();
  const [selectedPhaseIdx, setSelectedPhaseIdx] = useState<number | "all">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customTitle, setCustomTitle] = useState("");
  const [customSkill, setCustomSkill] = useState("");
  const [customHours, setCustomHours] = useState(5);
  const [customPhaseIdx, setCustomPhaseIdx] = useState(0);

  const allMilestones = state.roadmap.phases.flatMap((p) => p.milestones);
  const completedCount = allMilestones.filter((m) => m.completed).length;
  const pct = allMilestones.length > 0 ? Math.round((completedCount / allMilestones.length) * 100) : 0;

  const handleRegenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const missingSkillNames = state.skillGapAnalysis.missingSkills.map((m) => m.skill);
      const generated = await postAI<
        {
          targetRole: string;
          currentSkills: string[];
          missingSkills: string[];
          hoursPerWeek: number;
          graduationYear: string;
        },
        CareerRoadmap
      >("/api/ai/roadmap", {
        targetRole: state.profile.targetRole,
        currentSkills: state.profile.skills,
        missingSkills: missingSkillNames,
        hoursPerWeek: state.profile.hoursPerWeek,
        graduationYear: state.profile.graduationYear,
      });

      const normalized: CareerRoadmap = {
        ...generated,
        phases: generated.phases.map((phase, pIdx) => ({
          ...phase,
          milestones: phase.milestones.map((m, mIdx) => ({
            ...m,
            id: m.id || `ms-${Date.now()}-${pIdx}-${mIdx}`,
            completed: false,
          })),
        })),
      };
      setRoadmap(normalized);
      setSelectedPhaseIdx("all");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate roadmap.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    addCustomMilestone(customPhaseIdx, customTitle.trim(), customSkill.trim() || "General", customHours);
    setCustomTitle("");
    setCustomSkill("");
  };

  const phasesToDisplay =
    selectedPhaseIdx === "all"
      ? state.roadmap.phases.map((phase, idx) => ({ phase, idx }))
      : [{ phase: state.roadmap.phases[selectedPhaseIdx], idx: selectedPhaseIdx }].filter(
          (item) => Boolean(item.phase)
        );

  return (
    <div className="space-y-8">
      {/* Header Card */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-violet-700">
            Module 02 · Personalized Career Roadmap
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            {state.roadmap.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{state.roadmap.overview}</p>
          <p className="text-xs text-slate-500 pt-1">
            Target Role: <span className="font-semibold text-slate-800">{state.profile.targetRole}</span>{" "}
            <span aria-hidden="true">·</span>{" "}
            <span className="font-mono tabular-nums">{state.roadmap.estimatedWeeks} weeks</span>{" "}
            <span aria-hidden="true">·</span>{" "}
            <span className="font-mono tabular-nums">
              {completedCount}/{allMilestones.length} milestones ({pct}%)
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <button
            onClick={handleRegenerate}
            disabled={loading}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Building AI Roadmap...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Regenerate AI Roadmap
              </>
            )}
          </button>
          <div className="w-full sm:w-52 bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-violet-600 h-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <p>{error}</p>
        </div>
      )}

      {/* Phase Filter Segmented Control + Add Milestone */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            onClick={() => setSelectedPhaseIdx("all")}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedPhaseIdx === "all"
                ? "bg-white text-navy-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Phases
          </button>
          {state.roadmap.phases.map((phase, idx) => (
            <button
              key={phase.phaseTitle}
              onClick={() => setSelectedPhaseIdx(idx)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPhaseIdx === idx
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Phase {idx + 1}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddCustom} className="flex flex-wrap items-center gap-2">
          <select
            value={customPhaseIdx}
            onChange={(e) => setCustomPhaseIdx(Number(e.target.value))}
            aria-label="Target phase"
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            {state.roadmap.phases.map((_, idx) => (
              <option key={idx} value={idx}>
                Phase {idx + 1}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Add custom milestone..."
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white min-w-[200px]"
          />
          <input
            type="text"
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            placeholder="Skill tag"
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white w-28"
          />
          <input
            type="number"
            min={1}
            max={40}
            value={customHours}
            onChange={(e) => setCustomHours(Number(e.target.value))}
            aria-label="Estimated hours"
            className="px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white w-16"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Milestone
          </button>
        </form>
      </section>

      {/* Phases List */}
      <section className="space-y-6">
        {phasesToDisplay.map(({ phase, idx }) => {
          const phaseDone = phase.milestones.filter((m) => m.completed).length;
          return (
            <div key={phase.phaseTitle} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-navy-900">{phase.phaseTitle}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{phase.focus}</p>
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                  {phase.durationWeeks} weeks · {phaseDone}/{phase.milestones.length} done
                </div>
              </div>

              <ul className="divide-y divide-slate-100">
                {phase.milestones.map((ms) => (
                  <li key={ms.id} className="py-4 first:pt-1 last:pb-1">
                    <button
                      onClick={() => toggleMilestone(idx, ms.id)}
                      className="w-full flex items-start gap-4 text-left group cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          ms.completed
                            ? "bg-violet-600 border-violet-600 text-white"
                            : "border-slate-300 bg-white group-hover:border-violet-500"
                        }`}
                      >
                        {ms.completed && <Check className="w-3.5 h-3.5" />}
                      </span>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3
                            className={`text-sm font-semibold ${
                              ms.completed ? "line-through text-slate-400" : "text-slate-900"
                            }`}
                          >
                            {ms.title}
                          </h3>
                          <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                            {ms.skillTag} · {ms.estimatedHours} hrs
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{ms.description}</p>
                        <p className="text-xs text-violet-700 font-medium">
                          Free Resource: {ms.resourceHint}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
