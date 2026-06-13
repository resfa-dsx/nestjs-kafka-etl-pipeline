import { Injectable } from '@nestjs/common';
import {
  EnrichedActivityEventV1,
  enrichedActivityEventV1Schema,
} from 'app/contracts';
import { IdempotencyService } from 'app/database';
import { KAFKA_CONSUMERS, KAFKA_TOPICS, KafkaProducerService } from 'app/kafka';
import { StructuredLogger } from 'app/logger';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

@Injectable()
export class LoaderService {
  constructor(
    private readonly idempotency: IdempotencyService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: StructuredLogger,
  ) {}

  async handle(payload: unknown): Promise<void> {
    const event = await this.parse(payload);

    if (!event) {
      return;
    }

    const result = await this.processEvent(event);

    this.logger.logEvent('log', 'Handled enriched activity event', {
      eventId: event.eventId,
      consumerName: KAFKA_CONSUMERS.LOADER,
      result,
    });
  }

  private async parse(
    payload: unknown,
  ): Promise<EnrichedActivityEventV1 | null> {
    const result = enrichedActivityEventV1Schema.safeParse(payload);

    if (!result.success) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.ENRICHED_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.LOADER,
        reason: formatZodError(result.error),
        originalPayload: payload,
      });

      this.logger.logEvent(
        'warn',
        'Sent invalid enriched activity event to DLQ',
        {
          consumerName: KAFKA_CONSUMERS.LOADER,
        },
      );

      return null;
    }

    return result.data;
  }

  private async processEvent(
    event: EnrichedActivityEventV1,
  ): Promise<'processed' | 'skipped'> {
    try {
      return await this.idempotency.processOnce(
        {
          consumerName: KAFKA_CONSUMERS.LOADER,
          eventId: event.eventId,
          topic: KAFKA_TOPICS.ENRICHED_ACTIVITY_EVENTS,
        },
        async (tx) => {
          await tx.activityEvent.upsert({
            where: {
              eventId: event.eventId,
            },
            create: toActivityEventCreate(event),
            update: toActivityEventUpdate(event),
          });
        },
      );
    } catch (error) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.ENRICHED_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.LOADER,
        reason: errorMessage(error),
        originalPayload: event,
      });

      this.logger.logEvent(
        'error',
        'Sent failed enriched activity event to DLQ',
        {
          eventId: event.eventId,
          consumerName: KAFKA_CONSUMERS.LOADER,
        },
      );

      return 'processed';
    }
  }
}

function toActivityEventCreate(
  event: EnrichedActivityEventV1,
): Prisma.ActivityEventCreateInput {
  return {
    eventId: event.eventId,
    correlationId: event.correlationId,
    userId: event.userId,
    eventType: event.eventType,
    eventCategory: event.eventCategory,
    source: event.source,
    occurredAt: new Date(event.occurredAt),
    receivedAt: new Date(event.receivedAt),
    processedAt: new Date(event.processedAt),
    metadata: event.metadata as Prisma.InputJsonValue,
  };
}

function toActivityEventUpdate(
  event: EnrichedActivityEventV1,
): Prisma.ActivityEventUpdateInput {
  return {
    correlationId: event.correlationId,
    userId: event.userId,
    eventType: event.eventType,
    eventCategory: event.eventCategory,
    source: event.source,
    occurredAt: new Date(event.occurredAt),
    receivedAt: new Date(event.receivedAt),
    processedAt: new Date(event.processedAt),
    metadata: event.metadata as Prisma.InputJsonValue,
  };
}

function formatZodError(error: ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown processing error';
}
