import {
  activityEventTypeV1Schema,
  createDeadLetterEventV1,
  deadLetterEventV1Schema,
  rawActivityEventV1Schema,
} from './index';

describe('event contracts', () => {
  it('validates raw activity events', () => {
    const parsed = rawActivityEventV1Schema.parse({
      eventId: '7a6c6719-7f87-4725-8805-b1a0e6578641',
      correlationId: '53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd',
      userId: 'user-1',
      eventType: 'page.view',
      source: 'web',
      occurredAt: '2026-06-13T12:00:00.000Z',
      receivedAt: '2026-06-13T12:00:01.000Z',
      payload: { path: '/pricing' },
      metadata: { userAgent: 'jest' },
    });

    expect(parsed.eventId).toBe('7a6c6719-7f87-4725-8805-b1a0e6578641');
  });

  it('rejects invalid raw activity events', () => {
    expect(() =>
      rawActivityEventV1Schema.parse({
        eventId: 'not-a-uuid',
        userId: '',
      }),
    ).toThrow();
  });

  it('accepts only supported activity event types', () => {
    expect(activityEventTypeV1Schema.parse('page.view')).toBe('page.view');
    expect(activityEventTypeV1Schema.parse('user.signup')).toBe('user.signup');
    expect(activityEventTypeV1Schema.parse('button.click')).toBe(
      'button.click',
    );
    expect(() => activityEventTypeV1Schema.parse('order.created')).toThrow();
  });

  it('creates DLQ payloads with identifiers when present', () => {
    const dlq = createDeadLetterEventV1({
      originalTopic: 'raw.activity-events.v1',
      consumerName: 'normalizer-worker',
      reason: 'Invalid event',
      originalPayload: {
        eventId: 'event-1',
        correlationId: 'correlation-1',
        value: true,
      },
    });

    expect(dlq.eventId).toBe('event-1');
    expect(dlq.correlationId).toBe('correlation-1');
    expect(deadLetterEventV1Schema.parse(dlq)).toEqual(dlq);
  });
});
