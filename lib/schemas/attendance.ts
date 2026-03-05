import { z } from 'zod';

export const quickCreateWalkInSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email required'),
});

export const addWalkInSchema = z
  .object({
    playerId: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: z.string().optional(),
  })
  .refine(
    (value) => {
      if (value.playerId) {
        return true;
      }
      return Boolean(value.firstName && value.lastName && value.email);
    },
    {
      message: 'Select an existing player or provide first name, last name, and email',
    }
  );

export type AddWalkInSchema = z.infer<typeof addWalkInSchema>;
