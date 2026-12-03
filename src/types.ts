export type ModuleId =
  | "overview"
  | "discover"
  | "roadmap"
  | "learn"
  | "projects"
  | "opportunities"
  | "identity"
  | "jobs"
  | "agent";

export interface DailyGoal {
  id: string;
  title: string;
  category: "Skill" | "Project" | "Career" | "Application";
  minutes: number;
  completed: boolean;
}

export interface CareerMatch {
  title: string;
  matchScore: number;
  summary: string;
  medianEntrySalary: string;
  demandTrend: string;
  keySkills: string[];
  missingSkills: string[];
}

export interface SkillGapItem {
  skill: string;
  priority: "High" | "Medium" | "Foundation" | string;
  reason: string;
  estimatedHours: number;
}

export interface SkillGapAnalysis {
  targetRole: string;
  readinessEstimate: number;
  presentSkills: string[];
  missingSkills: SkillGapItem[];
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  skillTag: string;
  estimatedHours: number;
  resourceHint: string;
  completed: boolean;
}

export interface RoadmapPhase {
  phaseTitle: string;
  durationWeeks: number;
  focus: string;
  milestones: RoadmapMilestone[];
}

export interface CareerRoadmap {
  title: string;
  overview: string;
  estimatedWeeks: number;
  phases: RoadmapPhase[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  skill: string;
  format: "Course" | "Interactive" | "Docs" | "Video";
  duration: string;
  cost: "Free";
  url: string;
  description: string;
  completed: boolean;
}

export interface ProjectRecommendation {
  id: string;
  title: string;
  tagline: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | string;
  estimatedHours: number;
  techStack: string[];
  skillsBridged: string[];
  architectureSteps: string[];
  resumeBullet: string;
  status: "not_started" | "in_progress" | "completed";
  repoUrl?: string;
  demoUrl?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  kind: "Hackathon" | "Open Source" | "Fellowship" | "Scholarship";
  deadline: string;
  location: string;
  prizeOrStipend: string;
  skills: string[];
  description: string;
  url: string;
  saved: boolean;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  bullets: string[];
}

export interface ResumeEducation {
  school: string;
  degree: string;
  gpa: string;
  graduation: string;
  coursework: string;
}

export interface ResumeProfile {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  github: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  education: ResumeEducation;
  experiences: ResumeExperience[];
}

export interface JobPosting {
  id: string;
  title: string;
  company: string;
  type: "Internship" | "Co-op" | "New Grad";
  location: string;
  compensation: string;
  posted: string;
  requiredSkills: string[];
  description: string;
  status: "browse" | "saved" | "applied" | "interviewing";
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  suggestedPrompts?: string[];
}

export interface StudentProfile {
  name: string;
  major: string;
  year: string;
  graduationYear: string;
  hoursPerWeek: number;
  interests: string[];
  skills: string[];
  targetRole: string;
  streakDays: number;
}

export interface CareerOSState {
  profile: StudentProfile;
  dailyGoals: DailyGoal[];
  recommendedCareers: CareerMatch[];
  skillGapAnalysis: SkillGapAnalysis;
  roadmap: CareerRoadmap;
  learningResources: LearningResource[];
  projects: ProjectRecommendation[];
  opportunities: OpportunityItem[];
  resume: ResumeProfile;
  jobs: JobPosting[];
  chatMessages: AgentMessage[];
}
