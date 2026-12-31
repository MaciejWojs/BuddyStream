import { z } from 'zod';

export const internalServerErrorResponseSchema = z.object({
  message: z.literal('Internal Server Error')
});

export const unauthorizedResponseSchema = z.object({
  message: z.literal('Unauthorized')
});

export const domainErrorResponseSchema = z.object({
  code: z.string(),
  message: z.string()
});
