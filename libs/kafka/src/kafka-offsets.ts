import { KafkaContext } from '@nestjs/microservices';

type OffsetCommitter = {
  commitOffsets(offsets: KafkaOffset[]): Promise<void>;
};

type KafkaOffset = {
  topic: string;
  partition: number;
  offset: string;
};

export async function commitKafkaOffset(context: KafkaContext): Promise<void> {
  const consumer = context.getConsumer() as OffsetCommitter;
  const message = context.getMessage();

  await consumer.commitOffsets([
    {
      topic: context.getTopic(),
      partition: context.getPartition(),
      offset: (BigInt(message.offset) + 1n).toString(),
    },
  ]);
}
