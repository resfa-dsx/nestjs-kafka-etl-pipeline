import { Module } from '@nestjs/common';
import { SharedConfigModule } from 'app/config';
import { DatabaseModule } from 'app/database';
import { KafkaClientModule } from 'app/kafka';
import { LoggerModule } from 'app/logger';
import { NormalizerController } from './normalizer.controller';
import { NormalizerService } from './normalizer.service';

@Module({
  imports: [
    SharedConfigModule,
    DatabaseModule,
    LoggerModule,
    KafkaClientModule.register('normalizer-worker-producer'),
  ],
  controllers: [NormalizerController],
  providers: [NormalizerService],
})
export class AppModule {}
