import React, { useMemo, useState } from "react";
import { AlertCircle, BookOpen, Check, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizPayload {
  skill: string;
  lessonSummary: string;
  keyTakeaways: string[];
  questions: QuizQuestion[];
}

export function LearnModule() {
  const { state, toggleResourceCompleted, addSkill } = useCareer();
  const [formatFilter, setFormatFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedSkill, setSelectedSkill] = useState<string>(
    state.skillGapAnalysis.missingSkills[0]?.skill || "TypeScript"
  );
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const filteredResources = useMemo(() => {
    return state.learningResources.filter((res) => {
      const matchesFormat = formatFilter === "All" || res.format === formatFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.skill.toLowerCase().includes(q) ||
        res.provider.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [state.learningResources, formatFilter, searchQuery]);

  const gapSkillOptions = Array.from(
    new Set([
      ...state.skillGapAnalysis.missingSkills.map((m) => m.skill),
      ...state.profile.skills,
    ])
  );

  const handleGenerateLesson = async (skillToStudy: string) => {
    setSelectedSkill(skillToStudy);
    setQuizLoading(true);
    setQuizError(null);
    setAnswers({});
    setSubmitted(false);

    try {
      const data = await postAI<{ skill: string; targetRole: string }, QuizPayload>(
        "/api/ai/quiz",
        {
          skill: skillToStudy,
          targetRole: state.profile.targetRole,
        }
      );
      setQuiz(data);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Failed to generate micro-lesson.");
    } finally {
      setQuizLoading(false);
    }
  };

  const correctCount = quiz
    ? quiz.questions.filter((q, idx) => answers[idx] === q.correctIndex).length
    : 0;

  const isMastered = state.profile.skills.some(
    (s) => s.toLowerCase() === (quiz?.skill || selectedSkill).toLowerCase()
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-violet-700">
            Module 03 · Learn & Upskill (100% Free Curriculum)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
            Close skill gaps with free open courses and AI micro-lessons
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every resource below is free and mapped to high-signal student skills. Use the AI Skill Check studio to review core concepts and verify mastery with a quick 3-question quiz.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <select
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
            aria-label="Choose skill for AI lesson"
            className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
          >
            {gapSkillOptions.map((skill) => (
              <option key={skill} value={skill}>
                {skill}
              </option>
            ))}
          </select>
          <button
            onClick={() => handleGenerateLesson(selectedSkill)}
            disabled={quizLoading}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {quizLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Preparing Lesson...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Start AI Micro-Lesson
              </>
            )}
          </button>
        </div>
      </section>

      {quizError && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <p>{quizError}</p>
        </div>
      )}

      {/* Interactive AI Micro-Lesson & Quiz Panel */}
      {quiz && (
        <section className="bg-white rounded-xl border border-violet-300 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="space-y-1 max-w-3xl">
              <p className="text-xs font-medium text-violet-700">
                AI Micro-Lesson & Comprehension Check
              </p>
              <h2 className="text-xl font-bold text-navy-900">{quiz.skill}</h2>
              <p className="text-sm text-slate-700 leading-relaxed pt-1">{quiz.lessonSummary}</p>
            </div>

            {isMastered ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="w-4 h-4" />
                In Your Mastered Skills
              </span>
            ) : (
              <button
                onClick={() => addSkill(quiz.skill)}
                className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mark "{quiz.skill}" Mastered
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Key Engineering Takeaways</h3>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {quiz.keyTakeaways.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-6 border-t border-slate-100 pt-6">
            <h3 className="text-base font-semibold text-navy-900">Quick Skill Check</h3>
            {quiz.questions.map((q, qIdx) => {
              const userChoice = answers[qIdx];
              return (
                <div key={qIdx} className="space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = userChoice === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let btnStyle =
                        "border-slate-200 bg-white text-slate-800 hover:border-violet-400";
                      if (submitted) {
                        if (isCorrect) {
                          btnStyle = "border-emerald-500 bg-emerald-50 text-emerald-900";
                        } else if (isSelected && !isCorrect) {
                          btnStyle = "border-rose-400 bg-rose-50 text-rose-900";
                        }
                      } else if (isSelected) {
                        btnStyle = "border-violet-600 bg-violet-50 text-violet-900";
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left px-4 py-2.5 text-xs font-medium border rounded-lg transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="text-xs text-slate-600 pt-1">
                      <span className="font-semibold text-slate-800">Explanation:</span>{" "}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              {submitted ? (
                <div className="text-sm font-semibold text-navy-900">
                  Score:{" "}
                  <span className="font-mono tabular-nums text-violet-700">
                    {correctCount}/{quiz.questions.length}
                  </span>{" "}
                  {correctCount >= 2 && !isMastered && "— Great work! You can mark this skill mastered above."}
                </div>
              ) : (
                <span className="text-xs text-slate-500">
                  Select an option for each question to check your understanding.
                </span>
              )}

              {!submitted ? (
                <button
                  onClick={() => setSubmitted(true)}
                  disabled={Object.keys(answers).length < quiz.questions.length}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Answers
                </button>
              ) : (
                <button
                  onClick={() => handleGenerateLesson(quiz.skill)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  New Practice Set
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {["All", "Course", "Interactive", "Docs", "Video"].map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                formatFilter === fmt
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search free courses or skills..."
          className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-violet-600"
        />
      </section>

      {/* Free Learning Directory */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredResources.map((res) => (
          <div
            key={res.id}
            className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {res.provider} <span aria-hidden="true">·</span> {res.format}
                </span>
                <span className="font-mono tabular-nums text-emerald-700 font-medium">
                  {res.cost}
                </span>
              </div>
              <h3 className="text-base font-bold text-navy-900">{res.title}</h3>
              <p className="text-xs text-slate-500">
                Skill: <span className="font-semibold text-slate-800">{res.skill}</span>{" "}
                <span aria-hidden="true">·</span> {res.duration}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">{res.description}</p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => toggleResourceCompleted(res.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  res.completed
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {res.completed ? "Completed" : "Mark Complete"}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleGenerateLesson(res.skill)}
                  className="px-2.5 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-50 rounded-lg transition-colors cursor-pointer"
                >
                  Quiz Me
                </button>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
