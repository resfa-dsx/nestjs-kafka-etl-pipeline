import { Controller, Get } from '@nestjs/common';
import { TransformerWorkerService } from './transformer-worker.service';

@Controller()
export class TransformerWorkerController {
  constructor(private readonly transformerWorkerService: TransformerWorkerService) {}

  @Get()
  getHello(): string {
    return this.transformerWorkerService.getHello();
  }
}
