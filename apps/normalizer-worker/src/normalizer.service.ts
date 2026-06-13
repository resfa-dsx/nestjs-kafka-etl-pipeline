import { Injectable } from '@nestjs/common';
import {
  ActivityEventTypeV1,
  NormalizedActivityEventV1,
  RawActivityEventV1,
  rawActivityEventV1Schema,
} from 'app/contracts';
import { IdempotencyService } from 'app/database';
import { KAFKA_CONSUMERS, KAFKA_TOPICS, KafkaProducerService } from 'app/kafka';
import { StructuredLogger } from 'app/logger';
import { ZodError } from 'zod';

@Injectable()
export class NormalizerService {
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

    this.logger.logEvent('log', 'Handled raw activity event', {
      eventId: event.eventId,
      consumerName: KAFKA_CONSUMERS.NORMALIZER,
      result,
    });
  }

  private async parse(payload: unknown): Promise<RawActivityEventV1 | null> {
    const result = rawActivityEventV1Schema.safeParse(payload);

    if (!result.success) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.RAW_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.NORMALIZER,
        reason: formatZodError(result.error),
        originalPayload: payload,
      });

      this.logger.logEvent('warn', 'Sent invalid raw activity event to DLQ', {
        consumerName: KAFKA_CONSUMERS.NORMALIZER,
      });

      return null;
    }

    return result.data;
  }

  private async processEvent(
    event: RawActivityEventV1,
  ): Promise<'processed' | 'skipped'> {
    try {
      return await this.idempotency.processOnce(
        {
          consumerName: KAFKA_CONSUMERS.NORMALIZER,
          eventId: event.eventId,
          topic: KAFKA_TOPICS.RAW_ACTIVITY_EVENTS,
        },
        async () => {
          const normalized = this.normalize(event);
          await this.kafkaProducer.emit(
            KAFKA_TOPICS.NORMALIZED_ACTIVITY_EVENTS,
            normalized,
          );
        },
      );
    } catch (error) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.RAW_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.NORMALIZER,
        reason: errorMessage(error),
        originalPayload: event,
      });

      this.logger.logEvent('error', 'Sent failed raw activity event to DLQ', {
        eventId: event.eventId,
        consumerName: KAFKA_CONSUMERS.NORMALIZER,
      });

      return 'processed';
    }
  }

  private normalize(event: RawActivityEventV1): NormalizedActivityEventV1 {
    const eventType = event.eventType;

    return {
      eventId: event.eventId,
      correlationId: event.correlationId,
      userId: event.userId.trim(),
      eventType,
      eventCategory: eventCategory(eventType),
      source: event.source.trim().toLowerCase(),
      occurredAt: event.occurredAt,
      receivedAt: event.receivedAt,
      normalizedAt: new Date().toISOString(),
      metadata: event.metadata,
    };
  }
}

function eventCategory(eventType: ActivityEventTypeV1): string {
  return eventType.split('.')[0] ?? 'general';
}

function formatZodError(error: ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown processing error';
}
