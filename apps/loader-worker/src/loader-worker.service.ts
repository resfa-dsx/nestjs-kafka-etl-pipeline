import { Injectable } from '@nestjs/common';

@Injectable()
export class LoaderWorkerService {
  getHello(): string {
    return 'Hello World!';
  }
}
