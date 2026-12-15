import { z } from "zod";
import { ValidationError } from "../errors";

export const uuidSchema = z.uuid();
export const clinicDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const bookingChannelSchema = z.enum(["chat", "voice", "reception"]);

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

export const proposeBookingSchema = z.object({
  doctorId: uuidSchema,
  start: z.iso.datetime({ offset: true }),
  reason: z.string().trim().max(500).optional(),
  channel: bookingChannelSchema,
  conversationId: uuidSchema.optional(),
});

export const proposeRescheduleSchema = z.object({
  appointmentId: uuidSchema,
  start: z.iso.datetime({ offset: true }),
  channel: bookingChannelSchema,
  conversationId: uuidSchema.optional(),
});

export const proposeCancellationSchema = z.object({
  appointmentId: uuidSchema,
  channel: bookingChannelSchema,
  conversationId: uuidSchema.optional(),
});

export const findAppointmentSchema = z.object({
  appointmentId: uuidSchema.optional(),
  doctorId: uuidSchema.optional(),
  date: clinicDateSchema.optional(),
});

export const alternativeSlotsSchema = z.object({
  doctorId: uuidSchema,
  date: clinicDateSchema,
  time: z.string().regex(/^([01]\d|2[0-3]):(00|30)$/).optional(),
});

export const chatMessageSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: uuidSchema.optional(),
});

export function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError("The request is not valid.", parsed.error.flatten());
  }
  return parsed.data;
}
