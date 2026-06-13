import { Injectable } from '@nestjs/common';
import {
  EnrichedActivityEventV1,
  NormalizedActivityEventV1,
  normalizedActivityEventV1Schema,
} from 'app/contracts';
import { IdempotencyService } from 'app/database';
import { KAFKA_CONSUMERS, KAFKA_TOPICS, KafkaProducerService } from 'app/kafka';
import { StructuredLogger } from 'app/logger';
import { ZodError } from 'zod';

@Injectable()
export class TransformerService {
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

    this.logger.logEvent('log', 'Handled normalized activity event', {
      eventId: event.eventId,
      consumerName: KAFKA_CONSUMERS.TRANSFORMER,
      result,
    });
  }

  private async parse(
    payload: unknown,
  ): Promise<NormalizedActivityEventV1 | null> {
    const result = normalizedActivityEventV1Schema.safeParse(payload);

    if (!result.success) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.NORMALIZED_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.TRANSFORMER,
        reason: formatZodError(result.error),
        originalPayload: payload,
      });

      this.logger.logEvent(
        'warn',
        'Sent invalid normalized activity event to DLQ',
        {
          consumerName: KAFKA_CONSUMERS.TRANSFORMER,
        },
      );

      return null;
    }

    return result.data;
  }

  private async processEvent(
    event: NormalizedActivityEventV1,
  ): Promise<'processed' | 'skipped'> {
    try {
      return await this.idempotency.processOnce(
        {
          consumerName: KAFKA_CONSUMERS.TRANSFORMER,
          eventId: event.eventId,
          topic: KAFKA_TOPICS.NORMALIZED_ACTIVITY_EVENTS,
        },
        async () => {
          const enriched = this.enrich(event);
          await this.kafkaProducer.emit(
            KAFKA_TOPICS.ENRICHED_ACTIVITY_EVENTS,
            enriched,
          );
        },
      );
    } catch (error) {
      await this.kafkaProducer.emitDeadLetter({
        originalTopic: KAFKA_TOPICS.NORMALIZED_ACTIVITY_EVENTS,
        consumerName: KAFKA_CONSUMERS.TRANSFORMER,
        reason: errorMessage(error),
        originalPayload: event,
      });

      this.logger.logEvent(
        'error',
        'Sent failed normalized activity event to DLQ',
        {
          eventId: event.eventId,
          consumerName: KAFKA_CONSUMERS.TRANSFORMER,
        },
      );

      return 'processed';
    }
  }

  private enrich(event: NormalizedActivityEventV1): EnrichedActivityEventV1 {
    const now = new Date().toISOString();

    return {
      ...event,
      enrichedAt: now,
      processedAt: now,
      enrichment: {
        pipelineVersion: 'v1',
        priority: resolvePriority(event.eventType),
      },
    };
  }
}

function resolvePriority(eventType: string): 'low' | 'normal' | 'high' {
  if (/(checkout|purchase|order|payment)/.test(eventType)) {
    return 'high';
  }

  if (/(view|impression)/.test(eventType)) {
    return 'low';
  }

  return 'normal';
}

function formatZodError(error: ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown processing error';
}
