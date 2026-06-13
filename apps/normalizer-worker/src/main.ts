import { NestFactory } from '@nestjs/core';
import { NormalizerWorkerModule } from './normalizer-worker.module';

async function bootstrap() {
  const app = await NestFactory.create(NormalizerWorkerModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
