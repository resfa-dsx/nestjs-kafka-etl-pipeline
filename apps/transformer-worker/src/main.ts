import { NestFactory } from '@nestjs/core';
import { createKafkaMicroserviceOptions } from 'app/kafka';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice(
    AppModule,
    createKafkaMicroserviceOptions({
      clientId: 'transformer-worker',
      groupId: 'transformer-worker-group',
    }),
  );

  await app.listen();
}
bootstrap();
