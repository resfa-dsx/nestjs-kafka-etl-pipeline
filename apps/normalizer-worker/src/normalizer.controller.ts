import { Controller } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import { KAFKA_TOPICS, commitKafkaOffset } from 'app/kafka';
import { NormalizerService } from './normalizer.service';

@Controller()
export class NormalizerController {
  constructor(private readonly service: NormalizerService) {}

  @EventPattern(KAFKA_TOPICS.RAW_ACTIVITY_EVENTS)
  async handleRawActivityEvent(
    @Payload() payload: unknown,
    @Ctx() context: KafkaContext,
  ): Promise<void> {
    await this.service.handle(payload);
    await commitKafkaOffset(context);
  }
}
