import { Module } from '@nestjs/common';
import { SharedConfigModule } from 'app/config';
import { DatabaseModule } from 'app/database';
import { KafkaClientModule } from 'app/kafka';
import { LoggerModule } from 'app/logger';
import { TransformerController } from './transformer.controller';
import { TransformerService } from './transformer.service';

@Module({
  imports: [
    SharedConfigModule,
    DatabaseModule,
    LoggerModule,
    KafkaClientModule.register('transformer-worker-producer'),
  ],
  controllers: [TransformerController],
  providers: [TransformerService],
})
export class AppModule {}
