import { Injectable } from '@nestjs/common';

@Injectable()
export class NormalizerWorkerService {
  getHello(): string {
    return 'Hello World!';
  }
}
