import { z } from 'zod';

export const activityEventTypeV1Schema = z.enum([
  'page.view',
  'user.signup',
  'button.click',
]);

export type ActivityEventTypeV1 = z.infer<typeof activityEventTypeV1Schema>;
