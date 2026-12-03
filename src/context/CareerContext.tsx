import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_CAREER_STATE } from "../data/seedData";
import type {
  AgentMessage,
  CareerMatch,
  CareerOSState,
  CareerRoadmap,
  DailyGoal,
  JobPosting,
  ModuleId,
  ProjectRecommendation,
  ResumeProfile,
  SkillGapAnalysis,
  StudentProfile,
} from "../types";

const STORAGE_KEY = "careeros_workspace_v1";

export interface ReadinessBreakdown {
  totalScore: number;
  skillsScore: number;
  roadmapScore: number;
  projectsScore: number;
  identityScore: number;
  dailyMomentumScore: number;
}

interface CareerContextValue {
  state: CareerOSState;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  readiness: ReadinessBreakdown;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  addSkill: (skill: string) => void;
  removeSkill: (skill: string) => void;
  toggleDailyGoal: (id: string) => void;
  addDailyGoal: (goal: Omit<DailyGoal, "id" | "completed">) => void;
  deleteDailyGoal: (id: string) => void;
  setDiscoveryResults: (careers: CareerMatch[], analysis: SkillGapAnalysis) => void;
  setTargetCareer: (careerTitle: string, missingSkills?: string[]) => void;
  setRoadmap: (roadmap: CareerRoadmap) => void;
  toggleMilestone: (phaseIndex: number, milestoneId: string) => void;
  addCustomMilestone: (phaseIndex: number, title: string, skillTag: string, hours: number) => void;
  toggleResourceCompleted: (id: string) => void;
  addAIProjects: (projects: ProjectRecommendation[]) => void;
  updateProjectStatus: (id: string, status: ProjectRecommendation["status"]) => void;
  updateProjectLinks: (id: string, repoUrl: string, demoUrl: string) => void;
  toggleSaveOpportunity: (id: string) => void;
  updateResume: (patch: Partial<ResumeProfile>) => void;
  updateJobStatus: (id: string, status: JobPosting["status"]) => void;
  appendChatMessages: (messages: AgentMessage[]) => void;
  clearChatHistory: () => void;
  resetWorkspace: () => void;
}

const CareerContext = createContext<CareerContextValue | null>(null);

function loadSavedState(): CareerOSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CAREER_STATE;
    const parsed = JSON.parse(raw) as Partial<CareerOSState>;
    return {
      ...INITIAL_CAREER_STATE,
      ...parsed,
      profile: { ...INITIAL_CAREER_STATE.profile, ...(parsed.profile ?? {}) },
      resume: { ...INITIAL_CAREER_STATE.resume, ...(parsed.resume ?? {}) },
    };
  } catch {
    return INITIAL_CAREER_STATE;
  }
}

export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CareerOSState>(loadSavedState);
  const [activeModule, setActiveModule] = useState<ModuleId>("overview");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const readiness = useMemo<ReadinessBreakdown>(() => {
    const presentCount = state.profile.skills.length;
    const gapCount = state.skillGapAnalysis.missingSkills.filter(
      (g) => !state.profile.skills.some((s) => s.toLowerCase() === g.skill.toLowerCase())
    ).length;
    const totalSkillPool = Math.max(presentCount + gapCount, 1);
    const skillsScore = Math.min(30, Math.round((presentCount / totalSkillPool) * 30));

    const allMilestones = state.roadmap.phases.flatMap((p) => p.milestones);
    const doneMilestones = allMilestones.filter((m) => m.completed).length;
    const roadmapScore =
      allMilestones.length > 0
        ? Math.round((doneMilestones / allMilestones.length) * 25)
        : 0;

    const completedProjects = state.projects.filter((p) => p.status === "completed").length;
    const inProgressProjects = state.projects.filter((p) => p.status === "in_progress").length;
    const projectsScore = Math.min(20, completedProjects * 10 + inProgressProjects * 4);

    const hasSummary = state.resume.summary.trim().length > 40 ? 5 : 0;
    const hasEducation = state.resume.education.school.trim().length > 0 ? 5 : 0;
    const hasExp = state.resume.experiences.length > 0 ? 5 : 0;
    const identityScore = hasSummary + hasEducation + hasExp;

    const doneGoals = state.dailyGoals.filter((g) => g.completed).length;
    const dailyMomentumScore =
      state.dailyGoals.length > 0
        ? Math.round((doneGoals / state.dailyGoals.length) * 10)
        : 0;

    const totalScore = Math.min(
      100,
      skillsScore + roadmapScore + projectsScore + identityScore + dailyMomentumScore
    );

    return {
      totalScore,
      skillsScore,
      roadmapScore,
      projectsScore,
      identityScore,
      dailyMomentumScore,
    };
  }, [state]);

  const updateProfile = (patch: Partial<StudentProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const addSkill = (skill: string) => {
    const cleaned = skill.trim();
    if (!cleaned) return;
    setState((prev) => {
      if (prev.profile.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        profile: { ...prev.profile, skills: [...prev.profile.skills, cleaned] },
      };
    });
  };

  const removeSkill = (skill: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skills: prev.profile.skills.filter((s) => s !== skill),
      },
    }));
  };

  const toggleDailyGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed } : g
      ),
    }));
  };

  const addDailyGoal = (goal: Omit<DailyGoal, "id" | "completed">) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: [
        {
          id: `dg-${Date.now()}`,
          completed: false,
          ...goal,
        },
        ...prev.dailyGoals,
      ],
    }));
  };

  const deleteDailyGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.filter((g) => g.id !== id),
    }));
  };

  const setDiscoveryResults = (careers: CareerMatch[], analysis: SkillGapAnalysis) => {
    setState((prev) => ({
      ...prev,
      recommendedCareers: careers,
      skillGapAnalysis: analysis,
      profile: {
        ...prev.profile,
        targetRole: analysis.targetRole || prev.profile.targetRole,
      },
    }));
  };

  const setTargetCareer = (careerTitle: string, missingSkills?: string[]) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, targetRole: careerTitle },
      skillGapAnalysis: {
        ...prev.skillGapAnalysis,
        targetRole: careerTitle,
        missingSkills: missingSkills
          ? missingSkills.map((s) => ({
              skill: s,
              priority: "High",
              reason: `Core requirement for ${careerTitle} internships and entry-level roles.`,
              estimatedHours: 12,
            }))
          : prev.skillGapAnalysis.missingSkills,
      },
    }));
  };

  const setRoadmap = (roadmap: CareerRoadmap) => {
    setState((prev) => ({ ...prev, roadmap }));
  };

  const toggleMilestone = (phaseIndex: number, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: {
        ...prev.roadmap,
        phases: prev.roadmap.phases.map((phase, idx) =>
          idx !== phaseIndex
            ? phase
            : {
                ...phase,
                milestones: phase.milestones.map((ms) =>
                  ms.id === milestoneId ? { ...ms, completed: !ms.completed } : ms
                ),
              }
        ),
      },
    }));
  };

  const addCustomMilestone = (
    phaseIndex: number,
    title: string,
    skillTag: string,
    hours: number
  ) => {
    setState((prev) => ({
      ...prev,
      roadmap: {
        ...prev.roadmap,
        phases: prev.roadmap.phases.map((phase, idx) =>
          idx !== phaseIndex
            ? phase
            : {
                ...phase,
                milestones: [
                  ...phase.milestones,
                  {
                    id: `ms-${Date.now()}`,
                    title,
                    description: "Custom student milestone added to your readiness plan.",
                    skillTag: skillTag || "General",
                    estimatedHours: hours || 4,
                    resourceHint: "Self-directed study",
                    completed: false,
                  },
                ],
              }
        ),
      },
    }));
  };

  const toggleResourceCompleted = (id: string) => {
    setState((prev) => ({
      ...prev,
      learningResources: prev.learningResources.map((r) =>
        r.id === id ? { ...r, completed: !r.completed } : r
      ),
    }));
  };

  const addAIProjects = (newProjects: ProjectRecommendation[]) => {
    setState((prev) => {
      const existingTitles = new Set(prev.projects.map((p) => p.title.toLowerCase()));
      const filtered = newProjects.filter((p) => !existingTitles.has(p.title.toLowerCase()));
      return {
        ...prev,
        projects: [...filtered, ...prev.projects],
      };
    });
  };

  const updateProjectStatus = (id: string, status: ProjectRecommendation["status"]) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  };

  const updateProjectLinks = (id: string, repoUrl: string, demoUrl: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, repoUrl, demoUrl } : p
      ),
    }));
  };

  const toggleSaveOpportunity = (id: string) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === id ? { ...o, saved: !o.saved } : o
      ),
    }));
  };

  const updateResume = (patch: Partial<ResumeProfile>) => {
    setState((prev) => ({
      ...prev,
      resume: { ...prev.resume, ...patch },
    }));
  };

  const updateJobStatus = (id: string, status: JobPosting["status"]) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, status } : j)),
    }));
  };

  const appendChatMessages = (messages: AgentMessage[]) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, ...messages],
    }));
  };

  const clearChatHistory = () => {
    setState((prev) => ({
      ...prev,
      chatMessages: INITIAL_CAREER_STATE.chatMessages,
    }));
  };

  const resetWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_CAREER_STATE);
  };

  return (
    <CareerContext.Provider
      value={{
        state,
        activeModule,
        setActiveModule,
        readiness,
        updateProfile,
        addSkill,
        removeSkill,
        toggleDailyGoal,
        addDailyGoal,
        deleteDailyGoal,
        setDiscoveryResults,
        setTargetCareer,
        setRoadmap,
        toggleMilestone,
        addCustomMilestone,
        toggleResourceCompleted,
        addAIProjects,
        updateProjectStatus,
        updateProjectLinks,
        toggleSaveOpportunity,
        updateResume,
        updateJobStatus,
        appendChatMessages,
        clearChatHistory,
        resetWorkspace,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error("useCareer must be used inside CareerProvider");
  return ctx;
}
