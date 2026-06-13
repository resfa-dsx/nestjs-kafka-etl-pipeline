import { Module } from '@nestjs/common';
import { SharedConfigModule } from 'app/config';
import { DatabaseModule } from 'app/database';
import { KafkaClientModule } from 'app/kafka';
import { LoggerModule } from 'app/logger';
import { LoaderController } from './loader.controller';
import { LoaderService } from './loader.service';

@Module({
  imports: [
    SharedConfigModule,
    DatabaseModule,
    LoggerModule,
    KafkaClientModule.register('loader-worker-producer'),
  ],
  controllers: [LoaderController],
  providers: [LoaderService],
})
export class AppModule {}
