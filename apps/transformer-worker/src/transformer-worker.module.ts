import { Module } from '@nestjs/common';
import { TransformerWorkerController } from './transformer-worker.controller';
import { TransformerWorkerService } from './transformer-worker.service';

@Module({
  imports: [],
  controllers: [TransformerWorkerController],
  providers: [TransformerWorkerService],
})
export class TransformerWorkerModule {}
