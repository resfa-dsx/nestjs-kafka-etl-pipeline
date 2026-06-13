import { Test, TestingModule } from '@nestjs/testing';
import { NormalizerWorkerController } from './normalizer-worker.controller';
import { NormalizerWorkerService } from './normalizer-worker.service';

describe('NormalizerWorkerController', () => {
  let normalizerWorkerController: NormalizerWorkerController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [NormalizerWorkerController],
      providers: [NormalizerWorkerService],
    }).compile();

    normalizerWorkerController = app.get<NormalizerWorkerController>(NormalizerWorkerController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(normalizerWorkerController.getHello()).toBe('Hello World!');
    });
  });
});
