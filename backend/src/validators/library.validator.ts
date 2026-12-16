import { z } from 'zod';

export const createBookSchema = z.object({
  title:     z.string().min(1),
  author:    z.string().min(1),
  isbn:      z.string().min(1),
  category:  z.string().min(1),
  quantity:  z.number().int().min(0),
  available: z.number().int().min(0),
});

export const updateBookSchema = createBookSchema.partial();
