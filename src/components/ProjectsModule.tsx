import React, { useState } from "react";
import { AlertCircle, Check, Copy, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { ProjectRecommendation } from "../types";

interface ProjectsResponse {
  projects: Omit<ProjectRecommendation, "status">[];
}

export function ProjectsModule() {
  const { state, addAIProjects, updateProjectStatus, updateProjectLinks } = useCareer();
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">(
    "Intermediate"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectRecommendation["status"]>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleGenerateProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const missingSkillNames = state.skillGapAnalysis.missingSkills.map((m) => m.skill);
      const data = await postAI<
        {
          targetRole: string;
          currentSkills: string[];
          missingSkills: string[];
          difficulty: string;
        },
        ProjectsResponse
      >("/api/ai/projects", {
        targetRole: state.profile.targetRole,
        currentSkills: state.profile.skills,
        missingSkills: missingSkillNames,
        difficulty,
      });

      const normalized: ProjectRecommendation[] = data.projects.map((p, idx) => ({
        ...p,
        id: p.id || `proj-ai-${Date.now()}-${idx}`,
        status: "not_started",
      }));
      addAIProjects(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate project ideas.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyBullet = async (id: string, bullet: string) => {
    try {
      await navigator.clipboard.writeText(bullet);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const visibleProjects =
    statusFilter === "all"
      ? state.projects
      : state.projects.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-violet-700">
            Module 04 · Build Projects (Smart Project Recommendations)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Ship high-signal portfolio projects that bridge your skill gaps
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every project below is scoped for free hosting and directly exercises missing skills for{" "}
            <span className="font-semibold text-slate-800">{state.profile.targetRole}</span>. Completed projects automatically appear in your Resume & Portfolio.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <select
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
            }
            aria-label="Project difficulty"
            className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
          >
            <option value="Beginner">Beginner Scope</option>
            <option value="Intermediate">Intermediate Scope</option>
            <option value="Advanced">Advanced Scope</option>
          </select>
          <button
            onClick={handleGenerateProjects}
            disabled={loading}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Ideas...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Recommend Smart Projects
              </>
            )}
          </button>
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

      {/* Status Filter */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        {(
          [
            { key: "all", label: "All Projects" },
            { key: "not_started", label: "Not Started" },
            { key: "in_progress", label: "In Progress" },
            { key: "completed", label: "Completed" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === tab.key
                ? "bg-white text-navy-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Project Cards */}
      {visibleProjects.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No projects match this filter yet. Generate AI recommendations above or switch filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visibleProjects.map((project) => (
            <article
              key={project.id}
              className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {project.difficulty} <span aria-hidden="true">·</span>{" "}
                      {project.estimatedHours} hrs est.
                    </p>
                    <h2 className="text-lg font-bold text-navy-900 mt-1">{project.title}</h2>
                  </div>

                  <select
                    value={project.status}
                    onChange={(e) =>
                      updateProjectStatus(
                        project.id,
                        e.target.value as ProjectRecommendation["status"]
                      )
                    }
                    aria-label={`Status for ${project.title}`}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      project.status === "completed"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : project.status === "in_progress"
                        ? "border-violet-300 bg-violet-50 text-violet-800"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{project.tagline}</p>

                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                  <p>
                    <span className="font-semibold text-slate-800">Free Stack:</span>{" "}
                    {project.techStack.join(" · ")}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Skills Bridged:</span>{" "}
                    {project.skillsBridged.join(" · ")}
                  </p>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-semibold text-slate-800">Build Steps</h3>
                  <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-600">
                    {project.architectureSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-800">Resume Bullet Preview</h3>
                    <button
                      onClick={() => handleCopyBullet(project.id, project.resumeBullet)}
                      className="text-xs font-medium text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === project.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Bullet
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 italic leading-relaxed">
                    "{project.resumeBullet}"
                  </p>
                </div>
              </div>

              {/* Repo & Demo URL logging */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
                <input
                  type="url"
                  value={project.repoUrl || ""}
                  onChange={(e) =>
                    updateProjectLinks(project.id, e.target.value, project.demoUrl || "")
                  }
                  placeholder="GitHub repo URL"
                  aria-label="GitHub repo URL"
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={project.demoUrl || ""}
                    onChange={(e) =>
                      updateProjectLinks(project.id, project.repoUrl || "", e.target.value)
                    }
                    placeholder="Live demo URL"
                    aria-label="Live demo URL"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                  />
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open GitHub Repository"
                      className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
