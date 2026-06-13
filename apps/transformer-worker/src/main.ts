import { NestFactory } from '@nestjs/core';
import { TransformerWorkerModule } from './transformer-worker.module';

async function bootstrap() {
  const app = await NestFactory.create(TransformerWorkerModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
