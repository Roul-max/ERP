import { z } from 'zod';

export const createCourseSchema = z.object({
  code:       z.string().min(2),
  name:       z.string().min(2),
  credits:    z.number().int().min(1).max(10),
  department: z.string().min(2),
  semester:   z.number().int().min(1).max(10),
  faculty:    z.string().uuid().optional(),
});

export const updateCourseSchema = createCourseSchema.partial();
