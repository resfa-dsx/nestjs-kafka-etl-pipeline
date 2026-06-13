import { Controller } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import { KAFKA_TOPICS, commitKafkaOffset } from 'app/kafka';
import { TransformerService } from './transformer.service';

@Controller()
export class TransformerController {
  constructor(private readonly service: TransformerService) {}

  @EventPattern(KAFKA_TOPICS.NORMALIZED_ACTIVITY_EVENTS)
  async handleNormalizedActivityEvent(
    @Payload() payload: unknown,
    @Ctx() context: KafkaContext,
  ): Promise<void> {
    await this.service.handle(payload);
    await commitKafkaOffset(context);
  }
}
