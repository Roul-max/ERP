import { z } from 'zod';

export const createFeeSchema = z.object({
  student:   z.string().uuid(),
  amount:    z.number().positive(),
  type:      z.string().min(1),
  dueDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dueDate must be YYYY-MM-DD'),
});

export const payFeeSchema = z.object({
  transactionId: z.string().optional(),
});
