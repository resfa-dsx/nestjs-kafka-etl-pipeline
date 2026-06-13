import { NestFactory } from '@nestjs/core';
import { LoaderWorkerModule } from './loader-worker.module';

async function bootstrap() {
  const app = await NestFactory.create(LoaderWorkerModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
