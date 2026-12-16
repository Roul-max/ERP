import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as hostelService from '../services/hostel.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const createRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  const room = await hostelService.createRoom(req.body);
  res.status(201).json(room);
});

export const getAllRooms = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await hostelService.getAllRooms(req.query);
  res.json(result);
});

export const updateRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  const room = await hostelService.updateRoom(req.params.id, req.body);
  if (!room) throw new AppError('Room not found', 404);
  res.json(room);
});

export const deleteRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  await hostelService.deleteRoom(req.params.id);
  res.json({ message: 'Room removed' });
});
