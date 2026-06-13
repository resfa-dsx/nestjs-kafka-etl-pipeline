import { Injectable } from '@nestjs/common';

@Injectable()
export class TransformerWorkerService {
  getHello(): string {
    return 'Hello World!';
  }
}
