import { ConsoleLogger, Injectable, LogLevel } from '@nestjs/common';

@Injectable()
export class StructuredLogger extends ConsoleLogger {
  logEvent(
    level: LogLevel,
    message: string,
    context: Record<string, unknown> = {},
  ): void {
    const entry = JSON.stringify({
      level,
      message,
      timestamp: new Date().toISOString(),
      ...context,
    });

    if (level === 'error') {
      this.error(entry);
      return;
    }

    if (level === 'warn') {
      this.warn(entry);
      return;
    }

    this.log(entry);
  }
}
