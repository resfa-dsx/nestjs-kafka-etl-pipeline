import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ActivityEventsService } from './activity-events.service';

@Controller('activity-events')
export class ActivityEventsController {
  constructor(private readonly service: ActivityEventsService) {}

  @Post()
  async create(
    @Body() body: unknown,
    @Headers('x-correlation-id') correlationIdHeader?: string,
  ): Promise<{ eventId: string; correlationId: string; status: 'accepted' }> {
    return this.service.ingest(body, correlationIdHeader);
  }
}
