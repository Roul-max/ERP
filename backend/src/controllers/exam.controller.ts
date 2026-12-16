import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as examService from '../services/exam.service';
import { createExamSchema, addResultSchema } from '../validators/exam.validator';
import { asyncHandler } from '../utils/asyncHandler';

export const createExam = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createExamSchema.parse(req.body);
  const exam = await examService.createExam(data);
  res.status(201).json(exam);
});

export const getExams = asyncHandler(async (req: AuthRequest, res: Response) => {
  const exams = await examService.getExamsByFaculty(req.user.id, req.user.role);
  res.json(exams);
});

export const addResult = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = addResultSchema.parse(req.body);
  const result = await examService.addResult(data);
  res.json(result);
});

export const getMyResults = asyncHandler(async (req: AuthRequest, res: Response) => {
  const results = await examService.getStudentResults(req.user.id);
  res.json(results);
});

export const getExamResults = asyncHandler(async (req: AuthRequest, res: Response) => {
  const results = await examService.getExamResults(req.params.id);
  res.json(results);
});