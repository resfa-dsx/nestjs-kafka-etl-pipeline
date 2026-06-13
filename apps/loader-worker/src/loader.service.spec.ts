import { LoaderService } from './loader.service';

describe('LoaderService', () => {
  it('uses upsert for retry-safe persistence', async () => {
    const upsert = jest.fn<Promise<void>, [UpsertArgs]>().mockResolvedValue();
    const idempotency = {
      processOnce: jest.fn(async (_input: unknown, handler: LoaderHandler) =>
        handler({
          activityEvent: {
            upsert,
          },
        }),
      ),
    };
    const kafkaProducer = {
      emitDeadLetter: jest.fn(),
    };
    const logger = {
      logEvent: jest.fn(),
    };
    const service = new LoaderService(
      idempotency as never,
      kafkaProducer as never,
      logger as never,
    );

    await service.handle({
      eventId: '7a6c6719-7f87-4725-8805-b1a0e6578641',
      correlationId: '53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd',
      userId: 'user-1',
      eventType: 'page.view',
      eventCategory: 'page',
      source: 'web',
      occurredAt: '2026-06-13T12:00:00.000Z',
      receivedAt: '2026-06-13T12:00:01.000Z',
      normalizedAt: '2026-06-13T12:00:02.000Z',
      enrichedAt: '2026-06-13T12:00:03.000Z',
      processedAt: '2026-06-13T12:00:04.000Z',
      metadata: { path: '/pricing' },
      enrichment: {
        pipelineVersion: 'v1',
        priority: 'low',
      },
    });

    const [upsertArgs] = upsert.mock.calls[0];

    expect(upsertArgs.where.eventId).toBe(
      '7a6c6719-7f87-4725-8805-b1a0e6578641',
    );
    expect(upsertArgs.create.eventId).toBe(
      '7a6c6719-7f87-4725-8805-b1a0e6578641',
    );
    expect(upsertArgs.update.eventType).toBe('page.view');
  });

  it('sends invalid enriched events to the DLQ', async () => {
    const kafkaProducer = {
      emitDeadLetter: jest.fn(),
    };
    const service = new LoaderService(
      { processOnce: jest.fn() } as never,
      kafkaProducer as never,
      { logEvent: jest.fn() } as never,
    );

    await service.handle({ eventId: 'not-a-uuid' });

    expect(kafkaProducer.emitDeadLetter).toHaveBeenCalledWith(
      expect.objectContaining({
        consumerName: 'loader-worker',
        originalTopic: 'enriched.activity-events.v1',
      }),
    );
  });
});

type LoaderHandler = (tx: {
  activityEvent: {
    upsert: jest.Mock<Promise<void>, [UpsertArgs]>;
  };
}) => Promise<void>;

type UpsertArgs = {
  where: {
    eventId: string;
  };
  create: {
    eventId: string;
  };
  update: {
    eventType?: string;
  };
};
