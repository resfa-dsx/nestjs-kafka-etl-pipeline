import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

export type IdempotencyResult = 'processed' | 'skipped';

type ProcessOnceInput = {
  consumerName: string;
  eventId: string;
  topic: string;
};

class AlreadyProcessedError extends Error {}

@Injectable()
export class IdempotencyService {
  constructor(private readonly prisma: PrismaService) {}

  async isProcessed(consumerName: string, eventId: string): Promise<boolean> {
    const message = await this.prisma.processedKafkaMessage.findUnique({
      where: {
        consumerName_eventId: {
          consumerName,
          eventId,
        },
      },
    });

    return message !== null;
  }

  async processOnce(
    input: ProcessOnceInput,
    handler: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<IdempotencyResult> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const existing = await tx.processedKafkaMessage.findUnique({
          where: {
            consumerName_eventId: {
              consumerName: input.consumerName,
              eventId: input.eventId,
            },
          },
        });

        if (existing) {
          throw new AlreadyProcessedError();
        }

        await handler(tx);

        await tx.processedKafkaMessage.create({
          data: {
            consumerName: input.consumerName,
            eventId: input.eventId,
            topic: input.topic,
          },
        });
      });

      return 'processed';
    } catch (error) {
      if (error instanceof AlreadyProcessedError || isUniqueConstraint(error)) {
        return 'skipped';
      }

      throw error;
    }
  }
}

function isUniqueConstraint(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
