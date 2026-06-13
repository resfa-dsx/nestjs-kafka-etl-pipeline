import { z } from 'zod';
import { metadataSchema } from './raw-activity-event.v1';

export const enrichedActivityEventV1Schema = z.object({
  eventId: z.string().uuid(),
  correlationId: z.string().uuid(),
  userId: z.string().min(1),
  eventType: z.string().min(1),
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
