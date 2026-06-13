import { BadRequestException } from '@nestjs/common';
import { ActivityEventsService } from './activity-events.service';

describe('ActivityEventsService', () => {
  it('uses a valid x-correlation-id header when no body correlationId is provided', async () => {
    const kafkaProducer = {
      emit: jest.fn().mockResolvedValue(undefined),
    };
    const service = new ActivityEventsService(
      kafkaProducer as never,
      { logEvent: jest.fn() } as never,
    );

    const response = await service.ingest(
      {
        userId: 'user-1',
        eventType: 'page.view',
        source: 'web',
      },
      '53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd',
    );

    expect(response.correlationId).toBe('53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd');
    expect(kafkaProducer.emit).toHaveBeenCalledWith(
      'raw.activity-events.v1',
      expect.objectContaining({
        correlationId: '53f94f5d-7fe9-4f72-bcb8-9d8e10ad47dd',
      }),
    );
  });

  it('rejects an invalid x-correlation-id header', async () => {
    const service = new ActivityEventsService(
      { emit: jest.fn() } as never,
      { logEvent: jest.fn() } as never,
    );

    await expect(
      service.ingest(
        {
          userId: 'user-1',
          eventType: 'page.view',
          source: 'web',
        },
        'not-a-uuid',
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
