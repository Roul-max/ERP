import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as studentService from '../services/student.service';
import { createStudentSchema, updateStudentSchema } from '../validators/student.validator';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { ZodError } from 'zod';

export const create = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createStudentSchema.parse(req.body);
  const student = await studentService.createStudent(data);
  res.status(201).json(student);
});

export const getAll = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await studentService.getAllStudents(req.query);
  res.json(result);
});

export const update = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = updateStudentSchema.parse(req.body);
  const student = await studentService.updateStudent(req.params.id, data);
  res.json(student);
});

export const remove = asyncHandler(async (req: AuthRequest, res: Response) => {
  await studentService.deleteStudent(req.params.id);
  res.json({ message: 'Student removed' });
});