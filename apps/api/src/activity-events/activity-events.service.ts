import { BadRequestException, Injectable } from '@nestjs/common';
import {
  ActivityEventRequestV1,
  RawActivityEventV1,
  activityEventRequestV1Schema,
} from 'app/contracts';
import { KAFKA_TOPICS, KafkaProducerService } from 'app/kafka';
import { StructuredLogger } from 'app/logger';
import { randomUUID } from 'crypto';
import { z, ZodError } from 'zod';

const correlationIdHeaderSchema = z.string().uuid();

@Injectable()
export class ActivityEventsService {
  constructor(
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: StructuredLogger,
  ) {}

  async ingest(
    payload: unknown,
    correlationIdHeader?: string,
  ): Promise<{ eventId: string; correlationId: string; status: 'accepted' }> {
    const request = this.parseRequest(payload);
    const event = this.toRawEvent(request, correlationIdHeader);

    await this.kafkaProducer.emit(KAFKA_TOPICS.RAW_ACTIVITY_EVENTS, event);

    this.logger.logEvent('log', 'Accepted activity event', {
      eventId: event.eventId,
      correlationId: event.correlationId,
      topic: KAFKA_TOPICS.RAW_ACTIVITY_EVENTS,
    });

    return {
      eventId: event.eventId,
      correlationId: event.correlationId,
      status: 'accepted',
    };
  }

  private parseRequest(payload: unknown): ActivityEventRequestV1 {
    try {
      return activityEventRequestV1Schema.parse(payload);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          message: 'Invalid activity event payload',
          issues: error.issues,
        });
      }

      throw error;
    }
  }

  private toRawEvent(
    request: ActivityEventRequestV1,
    correlationIdHeader?: string,
  ): RawActivityEventV1 {
    const now = new Date().toISOString();
    const headerCorrelationId = parseCorrelationIdHeader(correlationIdHeader);

    return {
      ...request,
      eventId: request.eventId ?? randomUUID(),
      correlationId:
        request.correlationId ?? headerCorrelationId ?? randomUUID(),
      occurredAt: request.occurredAt ?? now,
      receivedAt: now,
    };
  }
}

function parseCorrelationIdHeader(header?: string): string | undefined {
  if (!header) {
    return undefined;
  }

  const trimmed = header.trim();

  if (trimmed.length === 0) {
    return undefined;
  }

  const parsed = correlationIdHeaderSchema.safeParse(trimmed);

  if (!parsed.success) {
    throw new BadRequestException({
      message: 'Invalid x-correlation-id header. Expected a UUID.',
    });
  }

  return parsed.data;
}
