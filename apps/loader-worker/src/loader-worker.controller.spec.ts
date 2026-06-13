import { Test, TestingModule } from '@nestjs/testing';
import { LoaderWorkerController } from './loader-worker.controller';
import { LoaderWorkerService } from './loader-worker.service';

describe('LoaderWorkerController', () => {
  let loaderWorkerController: LoaderWorkerController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [LoaderWorkerController],
      providers: [LoaderWorkerService],
    }).compile();

    loaderWorkerController = app.get<LoaderWorkerController>(LoaderWorkerController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(loaderWorkerController.getHello()).toBe('Hello World!');
    });
  });
});
