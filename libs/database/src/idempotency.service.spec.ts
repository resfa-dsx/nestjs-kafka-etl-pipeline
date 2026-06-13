import { IdempotencyService } from './idempotency.service';

describe('IdempotencyService', () => {
  it('runs the handler once and marks the message as processed', async () => {
    const processed = new Set<string>();
    const tx = createTransaction(processed);
    const prisma = {
      $transaction: jest.fn(async (callback: TransactionCallback) =>
        callback(tx),
      ),
      processedKafkaMessage: tx.processedKafkaMessage,
    };
    const service = new IdempotencyService(prisma as never);
    const handler = jest.fn();

    await expect(
      service.processOnce(
        {
          consumerName: 'normalizer-worker',
          eventId: 'event-1',
          topic: 'raw.activity-events.v1',
        },
        handler,
      ),
    ).resolves.toBe('processed');

    expect(handler).toHaveBeenCalledTimes(1);
    expect(processed.has('normalizer-worker:event-1')).toBe(true);
  });

  it('skips messages already processed by the same consumer', async () => {
    const processed = new Set<string>(['normalizer-worker:event-1']);
    const tx = createTransaction(processed);
    const prisma = {
      $transaction: jest.fn(async (callback: TransactionCallback) =>
        callback(tx),
      ),
      processedKafkaMessage: tx.processedKafkaMessage,
    };
    const service = new IdempotencyService(prisma as never);
    const handler = jest.fn();

    await expect(
      service.processOnce(
        {
          consumerName: 'normalizer-worker',
          eventId: 'event-1',
          topic: 'raw.activity-events.v1',
        },
        handler,
      ),
    ).resolves.toBe('skipped');

    expect(handler).not.toHaveBeenCalled();
  });
});

type Transaction = ReturnType<typeof createTransaction>;
type TransactionCallback = (tx: Transaction) => Promise<unknown>;

function createTransaction(processed: Set<string>) {
  return {
    processedKafkaMessage: {
      findUnique: jest.fn(
        ({
          where,
        }: {
          where: {
            consumerName_eventId: {
              consumerName: string;
              eventId: string;
            };
          };
        }) => {
          const key = `${where.consumerName_eventId.consumerName}:${where.consumerName_eventId.eventId}`;
          return Promise.resolve(
            processed.has(key) ? { id: 'processed' } : null,
          );
        },
      ),
      create: jest.fn(
        ({
          data,
        }: {
          data: {
            consumerName: string;
            eventId: string;
            topic: string;
          };
        }) => {
          processed.add(`${data.consumerName}:${data.eventId}`);
          return Promise.resolve(data);
        },
      ),
    },
  };
}
