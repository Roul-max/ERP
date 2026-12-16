import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as financeService from '../services/finance.service';
import { createFeeSchema, payFeeSchema } from '../validators/finance.validator';
import { asyncHandler } from '../utils/asyncHandler';

export const createFee = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createFeeSchema.parse(req.body);
  const fee = await financeService.createFee(data);
  res.status(201).json(fee);
});

export const getMyFees = asyncHandler(async (req: AuthRequest, res: Response) => {
  const fees = await financeService.getFeesByStudent(req.user.id);
  res.json(fees);
});

export const getAllFees = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await financeService.getAllFees(req.query);
  res.json(result);
});

export const payFee = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { transactionId } = payFeeSchema.parse(req.body);
  const fee = await financeService.payFee(req.params.id, transactionId || `TXN_${Date.now()}`);
  res.json(fee);
});