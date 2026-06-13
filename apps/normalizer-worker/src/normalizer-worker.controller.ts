import { Controller, Get } from '@nestjs/common';
import { NormalizerWorkerService } from './normalizer-worker.service';

@Controller()
export class NormalizerWorkerController {
  constructor(private readonly normalizerWorkerService: NormalizerWorkerService) {}

  @Get()
  getHello(): string {
    return this.normalizerWorkerService.getHello();
  }
}
