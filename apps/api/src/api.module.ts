import { Module } from '@nestjs/common';
import { SharedConfigModule } from 'app/config';
import { KafkaClientModule } from 'app/kafka';
import { LoggerModule } from 'app/logger';
import { ActivityEventsController } from './activity-events/activity-events.controller';
import { ActivityEventsService } from './activity-events/activity-events.service';

@Module({
  imports: [
    SharedConfigModule,
    LoggerModule,
    KafkaClientModule.register('activity-events-api'),
  ],
  controllers: [ActivityEventsController],
  providers: [ActivityEventsService],
})
export class ApiModule {}
