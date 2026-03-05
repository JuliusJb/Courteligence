import { z } from 'zod';

export const importPreviewSchema = z.object({
  fileName: z.string().min(1, 'CSV file is required'),
  text: z.string().min(1, 'CSV content is required'),
});

export const mappingSchema = z.record(z.string(), z.string().optional());

export type ImportPreviewSchema = z.infer<typeof importPreviewSchema>;
