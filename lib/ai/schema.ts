import { z } from "zod";
import { ASSISTANT_INTENTS } from "../../types/domain";

/** Structured assistant turn. The model proposes; the appointment service decides. */
export const assistantTurnSchema = z.object({
  intent: z.enum(ASSISTANT_INTENTS),
  reply: z.string().min(1),
  doctorName: z.string().optional(),
  specialty: z.string().optional(),
  dateExpression: z.string().optional(),
  time: z.string().optional(),
  confirmation: z.enum(["yes", "no", "unclear"]).optional(),
  emergency: z.boolean().optional(),
});

export type AssistantTurn = z.infer<typeof assistantTurnSchema>;
