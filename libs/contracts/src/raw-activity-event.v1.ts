import { z } from 'zod';

export const metadataSchema = z.record(z.unknown()).default({});

export const activityEventRequestV1Schema = z.object({
  eventId: z.string().uuid().optional(),
  correlationId: z.string().uuid().optional(),
  occurredAt: z.string().datetime().optional(),
  userId: z.string().min(1),
  eventType: z.string().min(1),
  source: z.string().min(1),
  payload: z.record(z.unknown()).default({}),
  metadata: metadataSchema,
});

export const rawActivityEventV1Schema = activityEventRequestV1Schema.extend({
  eventId: z.string().uuid(),
  correlationId: z.string().uuid(),
  occurredAt: z.string().datetime(),
  receivedAt: z.string().datetime(),
});

export type ActivityEventRequestV1 = z.infer<
  typeof activityEventRequestV1Schema
>;
export type RawActivityEventV1 = z.infer<typeof rawActivityEventV1Schema>;
