import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Copy, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { JobPosting } from "../types";

interface PrepResponse {
  pitch: string;
  talkingPoints: string[];
  prepChecklist: string[];
}

export function JobsModule() {
  const { state, updateJobStatus } = useCareer();
  const [statusFilter, setStatusFilter] = useState<"all" | JobPosting["status"]>("all");
  const [search, setSearch] = useState("");

  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prep, setPrep] = useState<PrepResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const computeMatch = (required: string[]) => {
    if (required.length === 0) return 100;
    const studentLower = state.profile.skills.map((s) => s.toLowerCase());
    const hits = required.filter((req) =>
      studentLower.some((s) => s.includes(req.toLowerCase()) || req.toLowerCase().includes(s))
    ).length;
    return Math.round((hits / required.length) * 100);
  };

  const filteredJobs = useMemo(() => {
    return state.jobs
      .filter((job) => {
        if (statusFilter !== "all" && job.status !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          job.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => computeMatch(b.requiredSkills) - computeMatch(a.requiredSkills));
  }, [state.jobs, statusFilter, search, state.profile.skills]);

  const handlePrepareApplication = async (job: JobPosting) => {
    setSelectedJob(job);
    setPrepLoading(true);
    setPrepError(null);
    setPrep(null);

    try {
      const data = await postAI<
        {
          title: string;
          organization: string;
          kind: string;
          requirements: string[];
          studentProfile: {
            name: string;
            major: string;
            graduationYear: string;
            targetRole: string;
            skills: string[];
            projects: string[];
          };
        },
        PrepResponse
      >("/api/ai/application-prep", {
        title: job.title,
        organization: job.company,
        kind: job.type,
        requirements: job.requiredSkills,
        studentProfile: {
          name: state.profile.name,
          major: state.profile.major,
          graduationYear: state.profile.graduationYear,
          targetRole: state.profile.targetRole,
          skills: state.profile.skills,
          projects: state.projects
            .filter((p) => p.status !== "not_started")
            .map((p) => p.title),
        },
      });
      setPrep(data);
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : "Failed to prepare application brief.");
    } finally {
      setPrepLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!prep) return;
    try {
      await navigator.clipboard.writeText(prep.pitch);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-violet-700">
            Module 07 · Internships & Jobs (Live Skill Match & Pipeline)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Explore internships ranked by your verified skill match
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every role calculates match percentage dynamically against your CareerOS skills. Track applications from Saved to Interviewing and generate tailored cover notes with Gemini AI.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6 shrink-0">
          <div>
            <p className="text-xs text-slate-500">Saved</p>
            <p className="text-xl font-bold font-mono tabular-nums text-navy-900">
              {state.jobs.filter((j) => j.status === "saved").length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Applied</p>
            <p className="text-xl font-bold font-mono tabular-nums text-navy-900">
              {state.jobs.filter((j) => j.status === "applied").length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Interviews</p>
            <p className="text-xl font-bold font-mono tabular-nums text-violet-700">
              {state.jobs.filter((j) => j.status === "interviewing").length}
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { key: "all", label: "All Roles" },
              { key: "browse", label: "Discover" },
              { key: "saved", label: "Saved" },
              { key: "applied", label: "Applied" },
              { key: "interviewing", label: "Interviewing" },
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

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, role, or skill..."
          className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-violet-600"
        />
      </section>

      {/* AI Cover Note & Interview Prep Drawer */}
      {selectedJob && (
        <section className="bg-white rounded-xl border border-violet-300 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-violet-700">
                AI Cover Note & Interview Prep
              </p>
              <h2 className="text-lg font-bold text-navy-900">
                {selectedJob.title} · {selectedJob.company}
              </h2>
            </div>
            <button
              onClick={() => setSelectedJob(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>

          {prepLoading && (
            <div className="py-6 flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
              Preparing personalized cover note and interview checklist...
            </div>
          )}

          {prepError && (
            <div className="flex items-center gap-2 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{prepError}</span>
            </div>
          )}

          {prep && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700">Tailored Cover Note</h3>
                  <button
                    onClick={handleCopy}
                    className="text-xs font-medium text-violet-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Note
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {prep.pitch}
                </p>
              </div>
              <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-1.5">
                    Recruiter Talking Points
                  </h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                    {prep.talkingPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-1.5">
                    Interview Checklist
                  </h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                    {prep.prepChecklist.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Job Listings */}
      {filteredJobs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No internships or jobs match this stage filter.
        </div>
      ) : (
        <section className="space-y-4">
          {filteredJobs.map((job) => {
            const matchPct = computeMatch(job.requiredSkills);
            return (
              <article
                key={job.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-semibold text-navy-900">{job.company}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.location}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{job.compensation}</span>
                    <span aria-hidden="true">·</span>
                    <span>Posted {job.posted}</span>
                  </div>

                  <h2 className="text-lg font-bold text-navy-900">{job.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{job.description}</p>
                  <p className="text-xs text-slate-500">
                    Skills Required: <span className="text-slate-800">{job.requiredSkills.join(" · ")}</span>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
                  <div className="text-left lg:text-right">
                    <span className="text-lg font-bold font-mono tabular-nums text-violet-700">
                      {matchPct}% Skill Match
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={job.status}
                      onChange={(e) =>
                        updateJobStatus(job.id, e.target.value as JobPosting["status"])
                      }
                      aria-label={`Pipeline status for ${job.title}`}
                      className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 text-slate-800 cursor-pointer"
                    >
                      <option value="browse">Not Applied</option>
                      <option value="saved">Saved</option>
                      <option value="applied">Applied</option>
                      <option value="interviewing">Interviewing</option>
                    </select>

                    <button
                      onClick={() => handlePrepareApplication(job)}
                      className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Cover & Prep
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
