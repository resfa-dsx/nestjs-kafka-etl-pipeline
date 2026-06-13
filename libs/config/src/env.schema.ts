import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  KAFKA_BROKERS: z.string().default('localhost:9092'),
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://postgres:postgres@localhost:5433/etl?schema=public'),
});

export type AppEnv = z.infer<typeof envSchema>;
