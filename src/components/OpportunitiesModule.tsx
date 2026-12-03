import React, { useMemo, useState } from "react";
import { AlertCircle, Bookmark, Check, Copy, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";
import type { OpportunityItem } from "../types";

interface PrepResponse {
  pitch: string;
  talkingPoints: string[];
  prepChecklist: string[];
}

export function OpportunitiesModule() {
  const { state, toggleSaveOpportunity } = useCareer();
  const [kindFilter, setKindFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);

  const [activeOpp, setActiveOpp] = useState<OpportunityItem | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepData, setPrepData] = useState<PrepResponse | null>(null);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const filtered = useMemo(() => {
    return state.opportunities.filter((o) => {
      if (savedOnly && !o.saved) return false;
      if (kindFilter !== "All" && o.kind !== kindFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.organization.toLowerCase().includes(q) ||
        o.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [state.opportunities, kindFilter, search, savedOnly]);

  const handleDraftPitch = async (opp: OpportunityItem) => {
    setActiveOpp(opp);
    setPrepLoading(true);
    setPrepError(null);
    setPrepData(null);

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
        title: opp.title,
        organization: opp.organization,
        kind: opp.kind,
        requirements: opp.skills,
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
      setPrepData(data);
    } catch (err) {
      setPrepError(err instanceof Error ? err.message : "Failed to draft application pitch.");
    } finally {
      setPrepLoading(false);
    }
  };

  const handleCopyPitch = async () => {
    if (!prepData) return;
    try {
      await navigator.clipboard.writeText(prepData.pitch);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 1800);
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
            Module 05 · Opportunities (Hackathons, Open Source & Fellowships)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Gain real-world proof before graduation
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Explore curated student hackathons, paid open-source cohorts, fellowships, and scholarships. Generate a tailored statement of interest grounded in your actual skills and projects.
          </p>
        </div>

        <button
          onClick={() => setSavedOnly((v) => !v)}
          className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            savedOnly
              ? "bg-violet-600 border-violet-600 text-white"
              : "bg-white border-slate-200 text-slate-800 hover:border-violet-400"
          }`}
        >
          {savedOnly
            ? `Showing Saved (${state.opportunities.filter((o) => o.saved).length})`
            : `Show Saved Only (${state.opportunities.filter((o) => o.saved).length})`}
        </button>
      </section>

      {/* Filter & Search */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {["All", "Open Source", "Hackathon", "Fellowship", "Scholarship"].map((k) => (
            <button
              key={k}
              onClick={() => setKindFilter(k)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                kindFilter === k
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search programs, orgs, or skills..."
          className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-violet-600"
        />
      </section>

      {/* AI Pitch Drawer / Card */}
      {activeOpp && (
        <section className="bg-white rounded-xl border border-violet-300 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-violet-700">AI Application Pitch Studio</p>
              <h2 className="text-lg font-bold text-navy-900">
                {activeOpp.title} — {activeOpp.organization}
              </h2>
            </div>
            <button
              onClick={() => setActiveOpp(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>

          {prepLoading && (
            <div className="py-6 flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
              Drafting tailored pitch from your skills and projects...
            </div>
          )}

          {prepError && (
            <div className="flex items-center gap-2 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{prepError}</span>
            </div>
          )}

          {prepData && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700">
                    Tailored Statement of Interest
                  </h3>
                  <button
                    onClick={handleCopyPitch}
                    className="text-xs font-medium text-violet-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedPitch ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Draft
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {prepData.pitch}
                </p>
              </div>
              <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Key Talking Points</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                    {prepData.talkingPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Prep Checklist</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                    {prepData.prepChecklist.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Opportunity Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No opportunities match your filters.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((opp) => (
            <article
              key={opp.id}
              className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {opp.kind} <span aria-hidden="true">·</span> {opp.organization}
                    </p>
                    <h2 className="text-lg font-bold text-navy-900 mt-1">{opp.title}</h2>
                  </div>
                  <button
                    onClick={() => toggleSaveOpportunity(opp.id)}
                    aria-label={opp.saved ? "Remove bookmark" : "Bookmark opportunity"}
                    className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      opp.saved
                        ? "border-violet-300 bg-violet-50 text-violet-700"
                        : "border-slate-200 text-slate-500 hover:text-navy-900"
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${opp.saved ? "fill-current" : ""}`} />
                  </button>
                </div>

                <p className="text-xs font-mono tabular-nums text-slate-600">
                  Deadline: {opp.deadline} <span aria-hidden="true">·</span> {opp.location}{" "}
                  <span aria-hidden="true">·</span> {opp.prizeOrStipend}
                </p>

                <p className="text-sm text-slate-600 leading-relaxed">{opp.description}</p>

                <p className="text-xs text-slate-500 pt-1">
                  Focus: {opp.skills.join(" · ")}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <button
                  onClick={() => handleDraftPitch(opp)}
                  className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Draft AI Pitch
                </button>
                <a
                  href={opp.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  Program Details
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
