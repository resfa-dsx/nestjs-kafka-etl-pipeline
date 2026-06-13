import {
  Inject,
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { createDeadLetterEventV1 } from 'app/contracts';
import { KAFKA_CLIENT, KAFKA_TOPICS } from './kafka.constants';

@Injectable()
export class KafkaProducerService
  implements OnModuleInit, OnApplicationShutdown
{
  constructor(@Inject(KAFKA_CLIENT) private readonly client: ClientKafka) {}

  async onModuleInit(): Promise<void> {
    await this.client.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.client.close();
  }

  async emit<TPayload>(topic: string, payload: TPayload): Promise<void> {
    await firstValueFrom(this.client.emit(topic, payload));
  }

  async emitDeadLetter(input: {
    originalTopic: string;
    consumerName: string;
    reason: string;
    originalPayload: unknown;
  }): Promise<void> {
    await this.emit(
      KAFKA_TOPICS.DEAD_LETTER_ACTIVITY_EVENTS,
      createDeadLetterEventV1(input),
    );
  }
}
