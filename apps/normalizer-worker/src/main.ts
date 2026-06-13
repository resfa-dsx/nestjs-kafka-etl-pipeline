import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { createKafkaMicroserviceOptions } from 'app/kafka';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    createKafkaMicroserviceOptions({
      clientId: 'normalizer-worker',
      groupId: 'normalizer-worker-group',
    }),
  );

  await app.listen();
}
void bootstrap();
