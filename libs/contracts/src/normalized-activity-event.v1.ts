import { z } from 'zod';
import { metadataSchema } from './raw-activity-event.v1';

export const normalizedActivityEventV1Schema = z.object({
  eventId: z.string().uuid(),
  correlationId: z.string().uuid(),
  userId: z.string().min(1),
  eventType: z.string().min(1),
  eventCategory: z.string().min(1),
  source: z.string().min(1),
  occurredAt: z.string().datetime(),
  receivedAt: z.string().datetime(),
  normalizedAt: z.string().datetime(),
  metadata: metadataSchema,
});

export type NormalizedActivityEventV1 = z.infer<
  typeof normalizedActivityEventV1Schema
>;
