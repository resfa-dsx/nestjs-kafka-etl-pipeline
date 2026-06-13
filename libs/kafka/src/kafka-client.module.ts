import { DynamicModule, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { KAFKA_CLIENT } from './kafka.constants';
import { getKafkaBrokers } from './kafka.options';
import { KafkaProducerService } from './kafka-producer.service';

@Module({})
export class KafkaClientModule {
  static register(clientId: string): DynamicModule {
    return {
      module: KafkaClientModule,
      imports: [
        ClientsModule.register([
          {
            name: KAFKA_CLIENT,
            transport: Transport.KAFKA,
            options: {
              client: {
                clientId,
                brokers: getKafkaBrokers(),
              },
              producerOnlyMode: true,
            },
          },
        ]),
      ],
      providers: [KafkaProducerService],
      exports: [ClientsModule, KafkaProducerService],
    };
  }
}
