import { Module } from '@nestjs/common';
import { NormalizerWorkerController } from './normalizer-worker.controller';
import { NormalizerWorkerService } from './normalizer-worker.service';

@Module({
  imports: [],
  controllers: [NormalizerWorkerController],
  providers: [NormalizerWorkerService],
})
export class NormalizerWorkerModule {}
