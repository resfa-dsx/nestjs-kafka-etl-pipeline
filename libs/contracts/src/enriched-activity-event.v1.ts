import { z } from 'zod';
import { activityEventTypeV1Schema } from './activity-event-type.v1';
import { metadataSchema } from './raw-activity-event.v1';

export const enrichedActivityEventV1Schema = z.object({
  eventId: z.string().uuid(),
  correlationId: z.string().uuid(),
  userId: z.string().min(1),
  eventType: activityEventTypeV1Schema,
  eventCategory: z.string().min(1),
  source: z.string().min(1),
  occurredAt: z.string().datetime(),
  receivedAt: z.string().datetime(),
  normalizedAt: z.string().datetime(),
  enrichedAt: z.string().datetime(),
  processedAt: z.string().datetime(),
  metadata: metadataSchema,
  enrichment: z.object({
    pipelineVersion: z.literal('v1'),
    priority: z.enum(['low', 'normal', 'high']),
  }),
});

export type EnrichedActivityEventV1 = z.infer<
  typeof enrichedActivityEventV1Schema
>;
