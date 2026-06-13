import { Controller, Get } from '@nestjs/common';
import { LoaderWorkerService } from './loader-worker.service';

@Controller()
export class LoaderWorkerController {
  constructor(private readonly loaderWorkerService: LoaderWorkerService) {}

  @Get()
  getHello(): string {
    return this.loaderWorkerService.getHello();
  }
}
