import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as hostelService from '../services/hostel.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { paginated, single } from '../utils/respond';
import { createRoomSchema, updateRoomSchema } from '../validators/hostel.validator';

export const createRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = createRoomSchema.safeParse(req.body);
  if (!body.success) throw new AppError(body.error.errors[0].message, 400);
  const room = await hostelService.createRoom(body.data);
  single(res, room, 201);
});

export const getAllRooms = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await hostelService.getAllRooms(req.query);
  paginated(res, result);
});

export const updateRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = updateRoomSchema.safeParse(req.body);
  if (!body.success) throw new AppError(body.error.errors[0].message, 400);
  const room = await hostelService.updateRoom(req.params.id, body.data);
  if (!room) throw new AppError('Room not found', 404);
  single(res, room);
});

export const deleteRoom = asyncHandler(async (req: AuthRequest, res: Response) => {
  await hostelService.deleteRoom(req.params.id);
  res.json({ success: true, message: 'Room removed' });
});
