import React, { useRef, useState } from "react";
import { AlertCircle, Bot, Loader2, RotateCcw, Send } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { postAI } from "../lib/api";

interface ChatResponse {
  reply: string;
  suggestedPrompts: string[];
}

export function AgentModule() {
  const { state, readiness, appendChatMessages, clearChatHistory } = useCareer();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const allMilestones = state.roadmap.phases.flatMap((p) => p.milestones);
  const completedMilestones = allMilestones.filter((m) => m.completed).length;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setInput("");
    setError(null);

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: "user" as const,
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedHistory = [...state.chatMessages, userMsg];
    appendChatMessages([userMsg]);
    setLoading(true);

    try {
      const response = await postAI<
        {
          messages: { role: string; content: string }[];
          studentContext: {
            name: string;
            major: string;
            graduationYear: string;
            targetRole: string;
            readinessScore: number;
            skills: string[];
            skillGaps: string[];
            roadmapCompleted: number;
            roadmapTotal: number;
            completedProjects: string[];
            dailyGoalsDone: number;
            dailyGoalsTotal: number;
          };
        },
        ChatResponse
      >("/api/ai/chat", {
        messages: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
        studentContext: {
          name: state.profile.name,
          major: state.profile.major,
          graduationYear: state.profile.graduationYear,
          targetRole: state.profile.targetRole,
          readinessScore: readiness.totalScore,
          skills: state.profile.skills,
          skillGaps: state.skillGapAnalysis.missingSkills.map((g) => g.skill),
          roadmapCompleted: completedMilestones,
          roadmapTotal: allMilestones.length,
          completedProjects: state.projects
            .filter((p) => p.status === "completed")
            .map((p) => p.title),
          dailyGoalsDone: state.dailyGoals.filter((g) => g.completed).length,
          dailyGoalsTotal: state.dailyGoals.length,
        },
      });

      appendChatMessages([
        {
          id: `msg-a-${Date.now()}`,
          role: "assistant",
          content: response.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          suggestedPrompts: response.suggestedPrompts,
        },
      ]);

      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI Career Agent.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const lastAssistant = [...state.chatMessages]
    .reverse()
    .find((m) => m.role === "assistant" && m.suggestedPrompts?.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-violet-700">
            Module 08 · AI Career Agent
          </p>
          <h1 className="text-2xl font-bold text-navy-900">
            Context-aware career mentor & mock interviewer
          </h1>
          <p className="text-xs text-slate-500">
            Connected to your profile: {state.profile.targetRole} ·{" "}
            <span className="font-mono tabular-nums">{readiness.totalScore}%</span> readiness ·{" "}
            <span className="font-mono tabular-nums">{state.profile.skills.length}</span> skills
          </p>
        </div>

        <button
          onClick={clearChatHistory}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Conversation
        </button>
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

      {/* Conversation Container */}
      <section className="bg-white rounded-xl border border-slate-200 flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {state.chatMessages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3.5 space-y-1.5 ${
                    isUser
                      ? "bg-navy-900 text-white"
                      : "bg-slate-50 border border-slate-200 text-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] opacity-75">
                    {!isUser && <Bot className="w-3.5 h-3.5 text-violet-700" />}
                    <span className="font-semibold">
                      {isUser ? state.profile.name : "CareerOS AI Agent"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-2 text-sm text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                Thinking through your profile...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggested Follow-Ups */}
        {lastAssistant?.suggestedPrompts && lastAssistant.suggestedPrompts.length > 0 && (
          <div className="px-6 py-3 border-t border-slate-100 flex flex-wrap items-center gap-2 bg-slate-50/50">
            <span className="text-xs text-slate-500 mr-1">Try asking:</span>
            {lastAssistant.suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(prompt)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-violet-400 text-slate-700 hover:text-violet-800 rounded-lg transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Message Input */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-200 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a weekly study plan, mock interview, project critique, or resume advice..."
            className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
