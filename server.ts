import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = "gemini-4-hydrogen";

function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleAIError(res: Response, err: unknown, context: string) {
  console.error(`[CareerOS AI Error - ${context}]:`, err);
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred while contacting Gemini AI.";
  const status = message.includes("API_KEY") || message.includes("not configured") ? 500 : 502;
  res.status(status).json({ error: message });
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as T;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Discover & AI Skill Gap Detection
  app.post("/api/ai/skill-gap", async (req: Request, res: Response) => {
    try {
      const { major, year, interests, currentSkills, targetRole, hoursPerWeek } = req.body ?? {};
      const ai = getAIClient();

      const prompt = `Analyze this university student's profile and return career recommendations and an exact skill gap breakdown.
Student Major: ${major || "Computer Science"}
Academic Year: ${year || "Junior"}
Interests: ${(interests || []).join(", ") || "Software systems, AI applications, product engineering"}
Current Skills: ${(currentSkills || []).join(", ") || "Python, HTML/CSS, Git"}
Target Role: ${targetRole || "Full-Stack Software Engineer"}
Weekly Study Capacity: ${hoursPerWeek || 10} hours/week

Provide 3 realistic, high-fit student career paths and a concrete skill gap analysis for their target role. Focus on free learning pathways and practical entry-level expectations.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a senior university career advisor and technical hiring specialist. Provide accurate, realistic, encouraging, and specific skill gap assessments for college students.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedCareers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    matchScore: { type: Type.INTEGER },
                    summary: { type: Type.STRING },
                    medianEntrySalary: { type: Type.STRING },
                    demandTrend: { type: Type.STRING },
                    keySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    "title",
                    "matchScore",
                    "summary",
                    "medianEntrySalary",
                    "demandTrend",
                    "keySkills",
                    "missingSkills",
                  ],
                },
              },
              targetAnalysis: {
                type: Type.OBJECT,
                properties: {
                  targetRole: { type: Type.STRING },
                  readinessEstimate: { type: Type.INTEGER },
                  presentSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  missingSkills: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        skill: { type: Type.STRING },
                        priority: { type: Type.STRING },
                        reason: { type: Type.STRING },
                        estimatedHours: { type: Type.INTEGER },
                      },
                      required: ["skill", "priority", "reason", "estimatedHours"],
                    },
                  },
                },
                required: ["targetRole", "readinessEstimate", "presentSkills", "missingSkills"],
              },
            },
            required: ["recommendedCareers", "targetAnalysis"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned an empty response." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "skill-gap");
    }
  });

  // 2. Personalized Career Roadmap Generator
  app.post("/api/ai/roadmap", async (req: Request, res: Response) => {
    try {
      const { targetRole, currentSkills, missingSkills, hoursPerWeek, graduationYear } =
        req.body ?? {};
      const ai = getAIClient();

      const prompt = `Create a structured, 3-phase learning and career readiness roadmap for a student targeting "${targetRole || "Full-Stack Software Engineer"}".
Current Skills: ${(currentSkills || []).join(", ") || "Python, Git"}
Priority Skill Gaps: ${(missingSkills || []).join(", ") || "TypeScript, React, SQL, System Design"}
Weekly Commitment: ${hoursPerWeek || 10} hours/week
Graduation Year: ${graduationYear || "2027"}

Each phase must have 3-4 actionable milestones with concrete deliverables and free resource suggestions (like MIT OCW, freeCodeCamp, MDN, Kaggle, CS50, roadmap.sh).`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You design actionable, semester-friendly career roadmaps for university students using free, open educational resources.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              overview: { type: Type.STRING },
              estimatedWeeks: { type: Type.INTEGER },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseTitle: { type: Type.STRING },
                    durationWeeks: { type: Type.INTEGER },
                    focus: { type: Type.STRING },
                    milestones: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          skillTag: { type: Type.STRING },
                          estimatedHours: { type: Type.INTEGER },
                          resourceHint: { type: Type.STRING },
                        },
                        required: [
                          "id",
                          "title",
                          "description",
                          "skillTag",
                          "estimatedHours",
                          "resourceHint",
                        ],
                      },
                    },
                  },
                  required: ["phaseTitle", "durationWeeks", "focus", "milestones"],
                },
              },
            },
            required: ["title", "overview", "estimatedWeeks", "phases"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned an empty roadmap." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "roadmap");
    }
  });

  // 3. Smart Project Recommendations
  app.post("/api/ai/projects", async (req: Request, res: Response) => {
    try {
      const { targetRole, currentSkills, missingSkills, difficulty } = req.body ?? {};
      const ai = getAIClient();

      const prompt = `Recommend 3 portfolio-worthy, free-to-build student engineering/career projects for someone targeting "${targetRole || "Full-Stack Engineer"}".
Current Skills: ${(currentSkills || []).join(", ") || "Python, JavaScript"}
Skill Gaps to Bridge: ${(missingSkills || []).join(", ") || "TypeScript, REST APIs, PostgreSQL"}
Preferred Difficulty: ${difficulty || "Intermediate"}

Ensure every project uses 100% free tools/tiers (Vite, React, FastAPI, SQLite, Hugging Face free inference, GitHub Pages/Vercel free tier, etc.) and includes a strong resume impact bullet.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a technical mentor recommending high-signal portfolio projects that bridge exact skill gaps and impress internship recruiters.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    tagline: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    estimatedHours: { type: Type.INTEGER },
                    techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                    skillsBridged: { type: Type.ARRAY, items: { type: Type.STRING } },
                    architectureSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                    resumeBullet: { type: Type.STRING },
                  },
                  required: [
                    "id",
                    "title",
                    "tagline",
                    "difficulty",
                    "estimatedHours",
                    "techStack",
                    "skillsBridged",
                    "architectureSteps",
                    "resumeBullet",
                  ],
                },
              },
            },
            required: ["projects"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned no project recommendations." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "projects");
    }
  });

  // 4. Micro-Lesson & Skill Check Quiz
  app.post("/api/ai/quiz", async (req: Request, res: Response) => {
    try {
      const { skill, targetRole } = req.body ?? {};
      const ai = getAIClient();

      const prompt = `Create a concise micro-lesson and 3-question skill check quiz for the skill "${skill || "TypeScript"}" in the context of a student preparing for "${targetRole || "Software Engineer"}".`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are an insightful university teaching assistant creating clear, practical technical micro-lessons and fair multiple-choice comprehension checks.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skill: { type: Type.STRING },
              lessonSummary: { type: Type.STRING },
              keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ["question", "options", "correctIndex", "explanation"],
                },
              },
            },
            required: ["skill", "lessonSummary", "keyTakeaways", "questions"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned an empty quiz." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "quiz");
    }
  });

  // 5. Resume Enhancer & ATS Review
  app.post("/api/ai/resume-review", async (req: Request, res: Response) => {
    try {
      const { targetRole, summary, bullets, skills } = req.body ?? {};
      const ai = getAIClient();

      const prompt = `Review this student's resume content for the target role "${targetRole || "Software Engineering Intern"}".
Skills Listed: ${(skills || []).join(", ")}
Summary: ${summary || ""}
Experience / Project Bullets:
${(bullets || []).map((b: string, i: number) => `${i + 1}. ${b}`).join("\n")}

Provide an ATS readiness estimate (0-100), 3 specific strengths, 3 actionable improvements, a sharpened 2-sentence professional summary, and upgraded impact-oriented versions of their bullets.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a technical university recruiter optimizing student resumes for clarity, quantified impact, and ATS alignment without fabricating fake experience.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              atsScore: { type: Type.INTEGER },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              rewrittenSummary: { type: Type.STRING },
              upgradedBullets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    improved: { type: Type.STRING },
                  },
                  required: ["original", "improved"],
                },
              },
            },
            required: ["atsScore", "strengths", "improvements", "rewrittenSummary", "upgradedBullets"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned an empty resume review." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "resume-review");
    }
  });

  // 6. Opportunity Pitch / Internship Prep Generator
  app.post("/api/ai/application-prep", async (req: Request, res: Response) => {
    try {
      const { title, organization, kind, requirements, studentProfile } = req.body ?? {};
      const ai = getAIClient();

      const prompt = `Draft tailored application materials for this student.
Opportunity / Role: ${title} at ${organization} (${kind})
Requirements / Focus: ${(requirements || []).join(", ")}
Student Name: ${studentProfile?.name || "Student"}
Major & Year: ${studentProfile?.major || "Computer Science"}, Class of ${studentProfile?.graduationYear || "2027"}
Target Role: ${studentProfile?.targetRole || "Software Engineer"}
Mastered Skills: ${(studentProfile?.skills || []).join(", ")}
Completed Projects: ${(studentProfile?.projects || []).join(", ")}

Write a crisp, authentic 130-word pitch/cover note, 3 tailored talking points, and 3 high-impact interview or application prep tips.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You write concise, authentic student pitches and interview preparation checklists grounded strictly in the student's actual skills and projects.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pitch: { type: Type.STRING },
              talkingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              prepChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["pitch", "talkingPoints", "prepChecklist"],
          },
        },
      });

      const data = safeJsonParse(response.text, null);
      if (!data) {
        res.status(502).json({ error: "Model returned an empty preparation brief." });
        return;
      }
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "application-prep");
    }
  });

  // 7. Conversational AI Career Agent
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    try {
      const { messages, studentContext } = req.body ?? {};
      const ai = getAIClient();

      const historyText = (messages || [])
        .slice(-10)
        .map((m: { role: string; content: string }) => `${m.role === "user" ? "Student" : "CareerOS Agent"}: ${m.content}`)
        .join("\n\n");

      const systemInstruction = `You are the CareerOS AI Career Agent — a practical, supportive, razor-sharp university career mentor.
You have live access to the student's workspace profile:
- Name: ${studentContext?.name || "Alex Chen"}
- Major & Graduation: ${studentContext?.major || "Computer Science"} (${studentContext?.graduationYear || "2027"})
- Target Career: ${studentContext?.targetRole || "Full-Stack Software Engineer"}
- Career Readiness Score: ${studentContext?.readinessScore ?? 64}%
- Mastered Skills: ${(studentContext?.skills || []).join(", ") || "None logged yet"}
- Priority Skill Gaps: ${(studentContext?.skillGaps || []).join(", ") || "None identified yet"}
- Roadmap Progress: ${studentContext?.roadmapCompleted ?? 0}/${studentContext?.roadmapTotal ?? 0} milestones completed
- Projects Completed: ${(studentContext?.completedProjects || []).join(", ") || "None yet"}
- Today's Daily Goals Completed: ${studentContext?.dailyGoalsDone ?? 0}/${studentContext?.dailyGoalsTotal ?? 0}

Be concrete, concise (under 220 words unless they ask for a detailed mock interview or plan), reference their real skills/gaps when helpful, and suggest 2-3 immediate next steps inside CareerOS.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Conversation so far:\n${historyText}\n\nRespond to the student's latest message clearly and actionably.`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              suggestedPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["reply", "suggestedPrompts"],
          },
        },
      });

      const data = safeJsonParse(response.text, {
        reply: response.text || "I am ready to help with your next career step.",
        suggestedPrompts: [],
      });
      res.json(data);
    } catch (err) {
      handleAIError(res, err, "chat");
    }
  });

  // Vite dev middleware or static production assets
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CareerOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start CareerOS server:", err);
  process.exit(1);
});
