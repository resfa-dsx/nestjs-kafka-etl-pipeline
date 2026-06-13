import { Test, TestingModule } from '@nestjs/testing';
import { TransformerWorkerController } from './transformer-worker.controller';
import { TransformerWorkerService } from './transformer-worker.service';

describe('TransformerWorkerController', () => {
  let transformerWorkerController: TransformerWorkerController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [TransformerWorkerController],
      providers: [TransformerWorkerService],
    }).compile();

    transformerWorkerController = app.get<TransformerWorkerController>(TransformerWorkerController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(transformerWorkerController.getHello()).toBe('Hello World!');
    });
  });
});
