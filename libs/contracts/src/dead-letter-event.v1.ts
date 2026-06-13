import { z } from 'zod';

export const deadLetterEventV1Schema = z.object({
  eventId: z.string().optional(),
  correlationId: z.string().optional(),
  originalTopic: z.string().min(1),
  consumerName: z.string().min(1),
  reason: z.string().min(1),
  failedAt: z.string().datetime(),
  originalPayload: z.unknown(),
});

export type DeadLetterEventV1 = z.infer<typeof deadLetterEventV1Schema>;

type DeadLetterInput = {
  originalTopic: string;
  consumerName: string;
  reason: string;
  originalPayload: unknown;
};

type PayloadWithIdentifiers = {
  eventId?: unknown;
  correlationId?: unknown;
};

export function createDeadLetterEventV1(
  input: DeadLetterInput,
): DeadLetterEventV1 {
  const payload =
    typeof input.originalPayload === 'object' && input.originalPayload !== null
      ? (input.originalPayload as PayloadWithIdentifiers)
      : {};

  return {
    eventId: typeof payload.eventId === 'string' ? payload.eventId : undefined,
    correlationId:
      typeof payload.correlationId === 'string'
        ? payload.correlationId
        : undefined,
    originalTopic: input.originalTopic,
    consumerName: input.consumerName,
    reason: input.reason,
    failedAt: new Date().toISOString(),
    originalPayload: input.originalPayload,
  };
}
