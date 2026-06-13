import { z } from 'zod';
import { activityEventTypeV1Schema } from './activity-event-type.v1';
import { metadataSchema } from './raw-activity-event.v1';

export const normalizedActivityEventV1Schema = z.object({
  eventId: z.string().uuid(),
  correlationId: z.string().uuid(),
  userId: z.string().min(1),
  eventType: activityEventTypeV1Schema,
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
