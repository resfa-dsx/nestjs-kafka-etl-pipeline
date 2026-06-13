import { Module } from '@nestjs/common';
import { IdempotencyService } from './idempotency.service';
import { PrismaService } from './prisma.service';

@Module({
  providers: [PrismaService, IdempotencyService],
  exports: [PrismaService, IdempotencyService],
})
export class DatabaseModule {}
