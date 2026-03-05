import { z } from 'zod';

export const createClubSchema = z.object({
  name: z.string().min(2, 'Club name is required'),
  sportType: z.enum(['pickleball', 'padel']).default('pickleball'),
  city: z.string().min(2, 'City is required'),
  country: z.string().min(2, 'Country is required'),
  timezone: z.string().min(3, 'Timezone is required'),
  totalCourts: z.coerce.number().int().min(1, 'At least one court is required'),
  primeHourDefinition: z.string().optional(),
  pricingPrime: z.coerce.number().nonnegative().optional(),
  pricingOffPeak: z.coerce.number().nonnegative().optional(),
  benchmarkOptIn: z.coerce.boolean().default(false),
});

export type CreateClubSchema = z.infer<typeof createClubSchema>;
