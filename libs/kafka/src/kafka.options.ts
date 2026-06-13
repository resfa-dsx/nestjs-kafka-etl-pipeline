import { MicroserviceOptions, Transport } from '@nestjs/microservices';

type KafkaMicroserviceConfig = {
  clientId: string;
  groupId: string;
};

export function getKafkaBrokers(): string[] {
  return (process.env.KAFKA_BROKERS ?? 'localhost:9092')
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean);
}

export function createKafkaMicroserviceOptions(
  config: KafkaMicroserviceConfig,
): MicroserviceOptions {
  return {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: config.clientId,
        brokers: getKafkaBrokers(),
      },
      consumer: {
        groupId: config.groupId,
      },
      run: {
        autoCommit: false,
      },
    },
  } as MicroserviceOptions;
}
