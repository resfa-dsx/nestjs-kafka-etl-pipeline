import { Controller } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import { KAFKA_TOPICS, commitKafkaOffset } from 'app/kafka';
import { LoaderService } from './loader.service';

@Controller()
export class LoaderController {
  constructor(private readonly service: LoaderService) {}

  @EventPattern(KAFKA_TOPICS.ENRICHED_ACTIVITY_EVENTS)
  async handleEnrichedActivityEvent(
    @Payload() payload: unknown,
    @Ctx() context: KafkaContext,
  ): Promise<void> {
    await this.service.handle(payload);
    await commitKafkaOffset(context);
  }
}
