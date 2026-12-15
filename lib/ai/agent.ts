import "server-only";
import type OpenAI from "openai";
import { chatModel, openai } from "./openai";
import { TOOL_DEFINITIONS, describeToolCall, runTool, type ToolContext } from "./tools";
import type { LlmMessage } from "./conversations";
import type { ChatCard, DoccyMood } from "../../types/doccy";

/**
 * One assistant turn: the model reads the history, calls tools (which hit the
 * appointment engine), and writes a reply. The model never writes to the database
 * directly — only tools do, and only through the engine's validations.
 */

const MAX_STEPS = 6;

export type AgentTurn = {
  reply: string;
  cards: ChatCard[];
  steps: string[];
  mood: DoccyMood;
  appointmentsChanged: boolean;
  history: LlmMessage[];
  outcomes: string[];
};

export async function runAgentTurn(options: {
  system: string;
  history: LlmMessage[];
  userText: string;
  tools: ToolContext;
  onStatus?: (text: string, mood: DoccyMood) => void;
}): Promise<AgentTurn> {
  const client = openai();
  const history: LlmMessage[] = [...options.history, { role: "user", content: options.userText }];
  const cards: ChatCard[] = [];
  const steps: string[] = [];
  const outcomes: string[] = [];
  let mood: DoccyMood = "idle";
  let appointmentsChanged = false;

  const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = TOOL_DEFINITIONS.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }));

  for (let step = 0; step < MAX_STEPS; step += 1) {
    const completion = await client.chat.completions.create({
      model: chatModel(),
      temperature: 0.2,
      messages: [{ role: "system", content: options.system }, ...(history as unknown as OpenAI.Chat.Completions.ChatCompletionMessageParam[])],
      tools,
      tool_choice: "auto",
      parallel_tool_calls: false,
    });
    const message = completion.choices[0]?.message;
    if (!message) throw new Error("Empty response from the AI service.");

    const toolCalls = (message.tool_calls ?? []).filter((c) => c.type === "function");
    if (toolCalls.length === 0) {
      const reply = (message.content ?? "").trim() || "Sorry, I didn't catch that. Could you say it another way?";
      history.push({ role: "assistant", content: reply });
      return { reply, cards, steps, mood: pickFinalMood(mood, reply), appointmentsChanged, history, outcomes };
    }

    history.push({
      role: "assistant",
      content: message.content ?? null,
      tool_calls: toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.function.name, arguments: c.function.arguments } })),
    });

    for (const call of toolCalls) {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(call.function.arguments || "{}");
      } catch {
        parsed = {};
      }
      const status = describeToolCall(call.function.name, parsed, options.tools.doctors);
      steps.push(status.text.replace(/…$/, ""));
      options.onStatus?.(status.text, status.mood);

      let content: string;
      try {
        const run = await runTool(call.function.name, parsed, options.tools);
        // Keep only the newest card of each kind except results, so the reply stays tidy.
        for (const card of run.cards) {
          const existing = cards.findIndex((c) => c.kind === card.kind && card.kind !== "result");
          if (existing >= 0) cards.splice(existing, 1);
          cards.push(card);
        }
        mood = run.mood;
        if (run.appointmentsChanged) appointmentsChanged = true;
        if (run.outcome) outcomes.push(run.outcome);
        content = JSON.stringify(run.result);
      } catch (error) {
        console.error(`Tool ${call.function.name} failed`, error);
        mood = "error";
        content = JSON.stringify({
          ok: false,
          message: error instanceof Error ? error.message : "The clinic system did not respond. Nothing was changed.",
        });
      }
      history.push({ role: "tool", tool_call_id: call.id, content });
    }
  }

  const reply = "I'm sorry, that took too many steps. Nothing was changed. Could you say it again more simply?";
  history.push({ role: "assistant", content: reply });
  return { reply, cards, steps, mood: "error", appointmentsChanged, history, outcomes };
}

function pickFinalMood(mood: DoccyMood, reply: string): DoccyMood {
  if (/1122|emergency/i.test(reply)) return "emergency";
  if (/can(no|')t (share|show)|privacy|only (show|see) your own/i.test(reply)) return "privacy";
  if (mood === "thinking" || mood === "checking") return "greeting";
  return mood;
}
