import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  Download,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { ResumeExperience } from "../types";

interface ResumeReviewResponse {
  atsScore: number;
  strengths: string[];
  improvements: string[];
  rewrittenSummary: string;
  upgradedBullets: { original: string; improved: string }[];
}

export function IdentityModule() {
  const { state, updateResume } = useCareer();
  const { resume } = state;

  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [review, setReview] = useState<ResumeReviewResponse | null>(null);

  const completedProjects = state.projects.filter((p) => p.status !== "not_started");

  const handleExperienceChange = (
    id: string,
    patch: Partial<ResumeExperience>
  ) => {
    updateResume({
      experiences: resume.experiences.map((exp) =>
        exp.id === id ? { ...exp, ...patch } : exp
      ),
    });
  };

  const handleAddExperience = () => {
    const next: ResumeExperience = {
      id: `exp-${Date.now()}`,
      role: "Software / Research Intern",
      organization: "Organization Name",
      period: "May 2026 – Aug 2026",
      location: "Remote",
      bullets: ["Built and tested a new module reducing task latency by 20%."],
    };
    updateResume({ experiences: [...resume.experiences, next] });
  };

  const handleDeleteExperience = (id: string) => {
    updateResume({
      experiences: resume.experiences.filter((exp) => exp.id !== id),
    });
  };

  const handleRunReview = async () => {
    setReviewLoading(true);
    setReviewError(null);

    const allBullets = [
      ...resume.experiences.flatMap((e) => e.bullets),
      ...completedProjects.map((p) => p.resumeBullet),
    ];

    try {
      const data = await postAI<
        {
          targetRole: string;
          summary: string;
          bullets: string[];
          skills: string[];
        },
        ResumeReviewResponse
      >("/api/ai/resume-review", {
        targetRole: state.profile.targetRole,
        summary: resume.summary,
        bullets: allBullets,
        skills: state.profile.skills,
      });
      setReview(data);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Failed to review resume.");
    } finally {
      setReviewLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = [
      `# ${resume.fullName}`,
      `${resume.headline}`,
      `${resume.email} | ${resume.phone} | ${resume.location} | ${resume.github} | ${resume.linkedin}`,
      "",
      "## Summary",
      resume.summary,
      "",
      "## Education",
      `**${resume.education.school}** — ${resume.education.degree} (${resume.education.graduation}) · GPA: ${resume.education.gpa}`,
      `Relevant Coursework: ${resume.education.coursework}`,
      "",
      "## Technical Skills",
      state.profile.skills.join(", "),
      "",
      "## Experience",
      ...resume.experiences.flatMap((exp) => [
        `### ${exp.role} — ${exp.organization} (${exp.period})`,
        ...exp.bullets.map((b) => `- ${b}`),
        "",
      ]),
      "## Projects",
      ...completedProjects.flatMap((p) => [
        `### ${p.title} (${p.techStack.join(", ")})`,
        `- ${p.resumeBullet}`,
        "",
      ]),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${resume.fullName.toLowerCase().replace(/\s+/g, "_")}_resume.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="no-print bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-violet-700">
            Module 06 · Professional Identity (Resume Builder & Portfolio Sync)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Build an ATS-ready resume synced with your projects and skills
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Edit your details on the left and preview your clean, recruiter-ready resume on the right. Export to PDF or Markdown anytime, or run Gemini AI review to sharpen impact bullets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleRunReview}
            disabled={reviewLoading}
            className="px-4 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {reviewLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Reviewing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                AI Resume Review
              </>
            )}
          </button>
          <button
            onClick={handleDownloadMarkdown}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export .MD
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>
        </div>
      </section>

      {reviewError && (
        <div
          role="alert"
          className="no-print bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <p>{reviewError}</p>
        </div>
      )}

      {/* AI Resume Review Feedback Panel */}
      {review && (
        <section className="no-print bg-white rounded-xl border border-violet-300 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-violet-700">AI ATS & Recruiter Critique</p>
              <h2 className="text-lg font-bold text-navy-900">
                Resume Alignment for {state.profile.targetRole}
              </h2>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold font-mono tabular-nums text-violet-700">
                {review.atsScore}%
              </span>
              <p className="text-xs text-slate-500">ATS Readiness</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900">Strengths</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                {review.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900">Priority Improvements</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                {review.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900">Suggested Summary Upgrade</h3>
              <button
                onClick={() => updateResume({ summary: review.rewrittenSummary })}
                className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Apply to Resume
              </button>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{review.rewrittenSummary}</p>
          </div>

          {review.upgradedBullets.length > 0 && (
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">Stronger Bullet Alternatives</h3>
              <div className="divide-y divide-slate-100">
                {review.upgradedBullets.map((item, idx) => (
                  <div key={idx} className="py-2.5 space-y-1 text-xs">
                    <p className="text-slate-400 line-through">{item.original}</p>
                    <p className="text-slate-900 font-medium">{item.improved}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Two-Column Editor & Live Resume Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form Editor */}
        <div className="no-print lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-navy-900">Contact & Headline</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={resume.fullName}
                onChange={(e) => updateResume({ fullName: e.target.value })}
                placeholder="Full Name"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.location}
                onChange={(e) => updateResume({ location: e.target.value })}
                placeholder="City, State"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="email"
                value={resume.email}
                onChange={(e) => updateResume({ email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.phone}
                onChange={(e) => updateResume({ phone: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.github}
                onChange={(e) => updateResume({ github: e.target.value })}
                placeholder="GitHub"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.linkedin}
                onChange={(e) => updateResume({ linkedin: e.target.value })}
                placeholder="LinkedIn"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <input
              type="text"
              value={resume.headline}
              onChange={(e) => updateResume({ headline: e.target.value })}
              placeholder="Headline"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <textarea
              rows={3}
              value={resume.summary}
              onChange={(e) => updateResume({ summary: e.target.value })}
              placeholder="Professional summary..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h2 className="text-base font-bold text-navy-900">Education</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={resume.education.school}
                onChange={(e) =>
                  updateResume({
                    education: { ...resume.education, school: e.target.value },
                  })
                }
                placeholder="University"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.education.degree}
                onChange={(e) =>
                  updateResume({
                    education: { ...resume.education, degree: e.target.value },
                  })
                }
                placeholder="Degree"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.education.graduation}
                onChange={(e) =>
                  updateResume({
                    education: { ...resume.education, graduation: e.target.value },
                  })
                }
                placeholder="Graduation"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={resume.education.gpa}
                onChange={(e) =>
                  updateResume({
                    education: { ...resume.education, gpa: e.target.value },
                  })
                }
                placeholder="GPA"
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <input
              type="text"
              value={resume.education.coursework}
              onChange={(e) =>
                updateResume({
                  education: { ...resume.education, coursework: e.target.value },
                })
              }
              placeholder="Relevant Coursework"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Experience</h2>
              <button
                onClick={handleAddExperience}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {resume.experiences.map((exp) => (
                <div key={exp.id} className="py-4 first:pt-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) =>
                        handleExperienceChange(exp.id, { role: e.target.value })
                      }
                      className="flex-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg"
                    />
                    <button
                      onClick={() => handleDeleteExperience(exp.id)}
                      aria-label={`Remove ${exp.role}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) =>
                        handleExperienceChange(exp.id, { organization: e.target.value })
                      }
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={exp.period}
                      onChange={(e) =>
                        handleExperienceChange(exp.id, { period: e.target.value })
                      }
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={exp.bullets.join("\n")}
                    onChange={(e) =>
                      handleExperienceChange(exp.id, {
                        bullets: e.target.value.split("\n"),
                      })
                    }
                    placeholder="One achievement bullet per line..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Printable ATS Resume Preview */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-8 sm:p-10 print-only-resume space-y-6">
          <header className="border-b border-slate-900 pb-4 space-y-1.5">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {resume.fullName}
            </h2>
            <p className="text-sm font-medium text-navy-800">{resume.headline}</p>
            <p className="text-xs text-slate-600">
              {resume.location} · {resume.email} · {resume.phone} · {resume.github} ·{" "}
              {resume.linkedin}
            </p>
          </header>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold tracking-wider uppercase text-navy-900">
              Summary
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{resume.summary}</p>
          </section>

          <section className="space-y-1.5 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold tracking-wider uppercase text-navy-900">
              Education
            </h3>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p className="font-semibold text-slate-900">
                {resume.education.school} — {resume.education.degree}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-600">
                {resume.education.graduation} · GPA {resume.education.gpa}
              </p>
            </div>
            <p className="text-xs text-slate-600">
              Coursework: {resume.education.coursework}
            </p>
          </section>

          <section className="space-y-1.5 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold tracking-wider uppercase text-navy-900">
              Technical Skills
            </h3>
            <p className="text-xs sm:text-sm text-slate-700">
              {state.profile.skills.join(" · ")}
            </p>
          </section>

          <section className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold tracking-wider uppercase text-navy-900">
              Experience
            </h3>
            {resume.experiences.map((exp) => (
              <div key={exp.id} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {exp.role} · {exp.organization}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {exp.period}
                  </p>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-xs sm:text-sm text-slate-700">
                  {exp.bullets
                    .filter((b) => b.trim().length > 0)
                    .map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold tracking-wider uppercase text-navy-900">
              Selected Projects (Synced from CareerOS)
            </h3>
            {completedProjects.length === 0 ? (
              <p className="text-xs text-slate-500">
                Start or complete a project in Build Projects to auto-populate here.
              </p>
            ) : (
              completedProjects.map((proj) => (
                <div key={proj.id} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{proj.title}</p>
                    <p className="text-xs text-slate-500">{proj.techStack.join(", ")}</p>
                  </div>
                  <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-700">
                    <li>{proj.resumeBullet}</li>
                  </ul>
                </div>
              ))
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
