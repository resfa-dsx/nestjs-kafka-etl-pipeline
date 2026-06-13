export const KAFKA_CLIENT = 'KAFKA_CLIENT';

export const KAFKA_TOPICS = {
  RAW_ACTIVITY_EVENTS: 'raw.activity-events.v1',
  NORMALIZED_ACTIVITY_EVENTS: 'normalized.activity-events.v1',
  ENRICHED_ACTIVITY_EVENTS: 'enriched.activity-events.v1',
  DEAD_LETTER_ACTIVITY_EVENTS: 'dead-letter.activity-events.v1',
} as const;

export const KAFKA_CONSUMERS = {
  NORMALIZER: 'normalizer-worker',
  TRANSFORMER: 'transformer-worker',
  LOADER: 'loader-worker',
} as const;
