import { Module } from '@nestjs/common';
import { LoaderWorkerController } from './loader-worker.controller';
import { LoaderWorkerService } from './loader-worker.service';

@Module({
  imports: [],
  controllers: [LoaderWorkerController],
  providers: [LoaderWorkerService],
})
export class LoaderWorkerModule {}
