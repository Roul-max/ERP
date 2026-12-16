import { z } from 'zod';

export const createExamSchema = z.object({
  course:     z.string().uuid(),
  name:       z.string().min(2),
  date:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  totalMarks: z.number().int().positive(),
});

export const addResultSchema = z.object({
  exam:          z.string().uuid(),
  student:       z.string().uuid(),
  marksObtained: z.number().min(0),
});
